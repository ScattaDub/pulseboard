const mflix = db.getSiblingDB('sample_mflix');
const supplies = db.getSiblingDB('sample_supplies');
const sandbox = db.getSiblingDB('sandbox');

print('--- 1 ---');
// What: the top 10 genres by number of movies.
// Why:
// - No $match: the report covers all movies, so there is nothing to filter out.
printjson(
  mflix.movies.aggregate([
    // One document per (movie, genre) pair. By default $unwind drops documents where `genres`
    // is missing, null or an empty array. That is fine here: a movie without genres does not
    // count toward any genre, so no options are needed.
    { $unwind: '$genres' },

    // GROUP BY genre. `'$genres'` is a field path expression (the value of `genres`,
    // a string after $unwind), not a string literal.
    { $group: { _id: '$genres', count: { $sum: 1 } } },

    // Most movies first. `_id: 1` breaks ties by name, so the order is deterministic.
    { $sort: { count: -1, _id: 1 } },

    // Must come after $sort: otherwise $limit would keep 10 arbitrary groups.
    { $limit: 10 },
  ]),
);

print('--- 3a ---');
// What: movies with 50+ comments (title and comment count), starting from `movies`.
// Why this is slow (measured: ~161 s, explain shows NestedLoopJoin):
// - All ~21k movies go into $lookup: nothing is filtered before it.
// - `comments.movie_id` has no index, so each lookup is a full scan of ~41k comments
//   (~21k x ~41k comparisons).
// - The 50+ filter comes after $lookup, so it does not reduce the join work at all.
printjson(
  mflix.movies
    .aggregate([
      // LEFT JOIN comments ON comments.movie_id = movies._id.
      // `as` always holds an array: all matching comments, or [] when there are none.
      {
        $lookup: {
          from: 'comments',
          localField: '_id',
          foreignField: 'movie_id',
          as: 'comments',
        },
      },
      // Keep only the title and turn the comments array into a number.
      // $size here is the aggregation expression (array length), not the find() query operator.
      { $project: { _id: 1, title: 1, commentsCount: { $size: '$comments' } } },
      // Works like HAVING: it needs commentsCount, which exists only after $lookup and $project.
      // That is exactly why this variant is slow: the filter cannot run before the join.
      { $match: { commentsCount: { $gte: 50 } } },
      { $sort: { commentsCount: -1, _id: 1 } },
    ])
    .toArray(),
);

print('--- 3b ---');
// What: the same report, starting from `comments`.
// Why this is fast (measured: ~23 ms):
// - $group reads `comments` once (no index needed) and collapses it into one document per movie.
// - $match keeps 243 groups, so $lookup runs only 243 times.
// - Each lookup searches `movies._id`, which always has an index.
//
// Conclusion (3a vs 3b):
// - Shrink the stream before $lookup, and look up by an indexed field.
//   3b: 243 indexed lookups. 3a: ~21k full scans of `comments`.
// - Expected, not measured here: an index on `comments.movie_id` should make each 3a lookup an index
//   scan instead of a full scan, but 3a would still run ~21k lookups and build comment arrays only
//   to count them. (To verify in PB-0.3.)
// - The results differ: 3b also finds one movie_id with 150 comments whose movie does not exist
//   (MongoDB has no foreign keys). 3a cannot see it because it starts from `movies`.
//   Here those orphans are dropped.
// - For Pulseboard: counting on the fly through $lookup does not scale, which is why
//   ADR 006 keeps denormalized counters (compare `num_mflix_comments` in `movies`).
printjson(
  mflix.comments
    .aggregate([
      // GROUP BY movie_id: one document per movie with its comment count.
      { $group: { _id: '$movie_id', commentsCount: { $sum: 1 } } },
      // HAVING count >= 50. It comes before $lookup, and that is the whole gain:
      // only 243 documents go into the join instead of ~21k.
      { $match: { commentsCount: { $gte: 50 } } },
      // Fetch the movie for its title: movies._id = group _id (movie_id), an indexed lookup.
      {
        $lookup: {
          from: 'movies',
          localField: '_id',
          foreignField: '_id',
          as: 'movies',
        },
      },
      // Drop orphans: comments whose movie no longer exists. $lookup always creates `movies`,
      // so $exists would always be true; an empty array is the real "not found" signal.
      { $match: { movies: { $ne: [] } } },
      // `'$movies.title'` on an array returns an array of titles; $first takes the single one.
      {
        $project: {
          _id: 1,
          title: { $first: '$movies.title' },
          commentsCount: 1,
        },
      },
      { $sort: { commentsCount: -1, _id: 1 } },
    ])
    .toArray(),
);

print('--- 4 ---');
// What: revenue by storeLocation (sum of price * quantity over all items of all sales).
// Why:
// - Each sale's total is computed inside the document in $project: $group then receives 5,000 documents.
//   $unwind would multiply them into 27,438 (one per item) for no gain.
// - A single `$sum` over the $map array directly inside $group gives 0: there $sum is an accumulator
//   over the group's documents, and it skips non-numeric values such as an array. It would work in
//   $group only as an accumulator $sum wrapped around an expression $sum; a separate $project is clearer.
// - storeLocation must be kept in $project: without it `'$storeLocation'` is missing in $group,
//   and all sales fall into a single group with `_id: null` holding the total of all stores (no error).
// - price is Decimal128 (exact decimal for money), and $multiply/$sum keep it Decimal128.
printjson(
  supplies.sales.aggregate([
    // One number per sale: $map turns items into [price * quantity, ...], and $sum as an
    // expression (outside $group) adds up that array. `$$item` is the $map variable, not a field.
    {
      $project: {
        storeLocation: 1,
        saleTotal: {
          $sum: {
            $map: {
              input: '$items',
              as: 'item',
              in: { $multiply: ['$$item.price', '$$item.quantity'] },
            },
          },
        },
      },
    },
    // GROUP BY storeLocation, SUM(sale total). Here $sum is an accumulator over the group's documents.
    {
      $group: {
        _id: '$storeLocation',
        revenue: { $sum: '$saleTotal' },
      },
    },
    // Highest revenue first.
    { $sort: { sum: -1, _id: 1 } },
  ]),
);

print('--- 6 ---');
// What: number of sales by purchaseMethod and the average customer age, in one query.
// Why:
// - $facet runs several independent sub-pipelines over the same input documents, so both reports
//   come from one aggregate call and one pass over `sales` instead of two separate queries.
// - The result is a single document: each facet name holds an array with that sub-pipeline's output.
// - The average age is computed over sales, not over unique customers. Customers are identified
//   only by customer.email, and all 5,000 sales have distinct emails, so each customer appears once
//   and both averages are the same. With repeat customers, sales would have to be grouped by email first.
printjson(
  supplies.sales.aggregate([
    {
      $facet: {
        // GROUP BY purchaseMethod, COUNT(*). Most frequent method first, ties broken by name.
        countOfSales: [
          { $group: { _id: '$purchaseMethod', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
        ],
        // `_id: null` puts all documents into one group, like SELECT AVG(age) FROM sales without GROUP BY.
        // $avg gets a field path ('$customer.age'), not a constant: { $avg: 1 } would always return 1.
        avgAge: [{ $group: { _id: null, avgAge: { $avg: '$customer.age' } } }],
      },
    },
  ]),
);

print('--- 8 ---');
// What: a PostgreSQL query from another project, rewritten as an aggregation:
// events whose tickets are more than 80% sold, with sold, total and the sold ratio.
//
// Original SQL:
//   SELECT e.title,
//          SUM(tt.quantity_sold)  AS sold,
//          SUM(tt.quantity_total) AS total,
//          ROUND(SUM(tt.quantity_sold)::numeric / SUM(tt.quantity_total), 4) AS ratio
//   FROM events e
//            JOIN ticket_types tt ON tt.event_id = e.id
//   GROUP BY e.id, e.title
//   HAVING SUM(tt.quantity_sold)::numeric / SUM(tt.quantity_total) > 0.8;
//
// Why:
// - Model: ticket types are embedded in the event as the `ticketTypes` array. An event has only
//   a few ticket types and they are read together with it. Embedding is a JOIN done at write time,
//   so the JOIN and GROUP BY disappear: one event is already one document, and the sums are
//   computed inside it (like the per-sale total in item 4).
// - The price of embedding: every ticket sale updates the event document, which becomes a hot
//   document for a popular event. If ticket types were updated that often or grew without bound,
//   a separate collection plus $lookup (grouped first, as in 3b) would be the better model.
// - No `::numeric` cast is needed: with integer operands $divide returns a double, so there is no
//   integer truncation as in PostgreSQL. (With a Decimal128 operand the result stays Decimal128.)
// - Division by zero: SQL never divides for an event without ticket types, because the INNER JOIN
//   drops it. Here such an event has total = 0, and $divide by zero would abort the whole query,
//   so $cond returns null instead and the HAVING filter drops it.
// - The filter compares the exact ratio, and rounding comes after it, like HAVING in SQL.
//   Rounding first would turn 0.84 into 0.8 at 1 place, and the event would be lost.

// Test data, recreated on every run. Expected: only Concert (140 / 150 = 0.9333).
// Movie (50 / 150 = 0.3333) is filtered out; Festival has no ticket types (total = 0).
sandbox.events.drop();

printjson(
  sandbox.events.insertMany([
    {
      title: 'Concert',
      ticketTypes: [
        { quantitySold: 90, quantityTotal: 100 },
        { quantitySold: 50, quantityTotal: 50 },
      ],
    },
    {
      title: 'Movie',
      ticketTypes: [
        { quantitySold: 30, quantityTotal: 100 },
        { quantitySold: 20, quantityTotal: 50 },
      ],
    },
    {
      title: 'Festival',
      ticketTypes: [],
    },
  ]),
);

printjson(
  sandbox.events.aggregate([
    // SUM(quantity_sold), SUM(quantity_total) per event. `'$ticketTypes.quantitySold'` on an array
    // returns an array of numbers, and $sum as an expression adds them up. Empty array -> 0.
    {
      $project: {
        _id: 1,
        title: 1,
        sold: { $sum: '$ticketTypes.quantitySold' },
        total: { $sum: '$ticketTypes.quantityTotal' },
      },
    },
    // A separate stage: expressions see only the stage's input document, so fields computed in a
    // stage cannot be used by other expressions of that same stage (like a SELECT alias in SQL).
    // Unlike PostgreSQL there is no error: the field is simply missing, `$eq: ['$total', 0]` is false,
    // and $divide with missing operands returns null.
    {
      $project: {
        _id: 1,
        title: 1,
        sold: 1,
        total: 1,
        ratio: {
          $cond: {
            if: {
              $eq: ['$total', 0],
            },
            then: null,
            else: { $divide: ['$sold', '$total'] },
          },
        },
      },
    },
    // HAVING ratio > 0.8 on the exact value. A null ratio (no ticket types) never matches $gt.
    { $match: { ratio: { $gt: 0.8 } } },
    // ROUND(ratio, 4), only for the output and only after filtering.
    {
      $project: {
        _id: 1,
        title: 1,
        sold: 1,
        total: 1,
        ratio: { $round: ['$ratio', 4] },
      },
    },
  ]),
);

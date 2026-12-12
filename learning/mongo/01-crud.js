const mflix = db.getSiblingDB('sample_mflix');
const sandbox = db.getSiblingDB('sandbox');

print('--- 2.1 ---');
// What: the top 10 Drama movies from 1999 by `imdb.rating` (descending), showing only `title`, `year` and `genres`.
// Why:
// - `genres` is an array: comparing it with a string matches if any element equals that string.
// - `genres` and `year` are in one filter object, so MongoDB combines them with an implicit AND.
// - `_id: 0`: `_id` is included by default, even when the other fields are listed with 1, so it must be excluded explicitly.
// - `'imdb.rating'` is quoted: without quotes JS reads `imdb` as the key and fails on the dot;
//   as a string it reaches MongoDB unchanged, and MongoDB treats the dot as a path to a nested field.
printjson(
  mflix.movies
    .find(
      {
        genres: 'Drama',
        year: 1999,
      },
      { title: 1, year: 1, genres: 1, _id: 0 },
    )
    .sort({ 'imdb.rating': -1 })
    .limit(10),
);

print('--- 2.2 ---');
// What: all movies with Keanu Reeves in `cast`, showing only `title`, `year` and `genres`.
// Why:
// - `cast` is an array: the value is compared with every element, as with `genres` in 2.1.
printjson(
  mflix.movies
    .find(
      {
        cast: 'Keanu Reeves',
      },
      { title: 1, year: 1, genres: 1, _id: 0 },
    )
    .toArray(),
);

print('--- 2.3 ---');
// What: all movies with `imdb.rating` > 8 and `imdb.votes` > 100000.
// Why:
// - All matches are printed because the task does not limit the output.
// - `$gt` with a number compares only numeric values; documents where the field has another type are not compared at all.
// - No `$and`: the conditions are on different fields. `$and` is needed only when the same key would repeat in one object.
printjson(
  mflix.movies
    .find(
      {
        'imdb.rating': { $gt: 8 },
        'imdb.votes': { $gt: 100000 },
      },
      { title: 1, year: 1, genres: 1, _id: 0 },
    )
    .toArray(),
);

print('--- 2.4 ---');
// What: the number of movies longer than 180 minutes.
// Why:
// - `countDocuments` returns only the count, not the documents.
// - `runtime` holds the movie duration in minutes.
printjson(
  mflix.movies.countDocuments({
    runtime: { $gt: 180 },
  }),
);

print('--- 2.5 ---');
// What: all movies whose `genres` contain both Comedy and Romance.
// Why:
// - `$all` matches arrays that contain every listed value, in any order and alongside other values.
// - Unlike `$and`, the `genres` key is not repeated, and unlike `$in` (any of the values), all values are required.
printjson(
  mflix.movies
    .find(
      { genres: { $all: ['Comedy', 'Romance'] } },
      { title: 1, year: 1, genres: 1, _id: 0 },
    )
    .toArray(),
);

print('--- 2.6 ---');
// What: all movies without a `metacritic` field.
// Why:
// - `$exists: false` checks whether the field is present at all.
// - `metacritic: null` would match both a missing field and a field stored as `null`.
// - `metacritic: { $type: 'null' }` matches only a field stored as `null`.
printjson(
  mflix.movies
    .find(
      {
        metacritic: { $exists: false },
      },
      { title: 1, year: 1, genres: 1, _id: 0 },
    )
    .toArray(),
);

print('--- 3 ---');
print('--- 3.1 ---');
// What: insert one item with a nested object (`author`) and an array (`tags`), then print its `_id`.
// Why:
// - `drop()` first, so every run starts from an empty collection. `drop()` also removes indexes; `deleteMany({})` would keep them.
// - `insertOne` returns the operation result (`{ acknowledged, insertedId }`), not the document, so `_id` is taken from `insertedId`.
sandbox.items.drop();

const itemId = sandbox.items.insertOne({
  title: 'Dark mode for the dashboard',
  status: 'open',
  votes: 3,
  author: { name: 'Alice', plan: 'free' },
  tags: ['ui', 'settings'],
  draftNote: 'check with design team',
  createdAt: new Date(),
}).insertedId;

printjson(itemId);

print('--- 3.2 ---');
// What: update the item with `$set`, `$inc`, `$push`, `$addToSet`, `$pull` and `$unset`, printing the result and the document after each step.
// Why:
// - `$set` sets a field's value; with dot notation (`'author.plan'`) it changes a nested field.
// - `$inc` increases a numeric field by the given amount.
// - `$push` appends to an array even if the value is already there.
// - `$addToSet` appends only if the value is missing; otherwise nothing changes (`modifiedCount: 0`).
// - `$pull` removes every array element equal to the value.
// - `$unset` removes the field; the value in `{ draftNote: '' }` is ignored.
const res = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $set: { status: 'close' },
  },
);

printjson(res);
printjson(sandbox.items.findOne({ _id: itemId }));

const res1 = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $inc: { votes: 1 },
  },
);

printjson(res1);
printjson(sandbox.items.findOne({ _id: itemId }));

const res2 = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $set: { 'author.plan': 'payable' },
  },
);

printjson(res2);
printjson(sandbox.items.findOne({ _id: itemId }));

const res3 = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $push: { tags: 'ui' },
  },
);

printjson(res3);
printjson(sandbox.items.findOne({ _id: itemId }));

const res4 = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $addToSet: { tags: 'ui' },
  },
);

printjson(res4);
printjson(sandbox.items.findOne({ _id: itemId }));

const res5 = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $addToSet: { tags: 'mobile' },
  },
);

printjson(res5);
printjson(sandbox.items.findOne({ _id: itemId }));

const res6 = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $pull: { tags: 'ui' },
  },
);

printjson(res6);
printjson(sandbox.items.findOne({ _id: itemId }));

const res7 = sandbox.items.updateOne(
  {
    _id: itemId,
  },
  {
    $unset: { draftNote: '' },
  },
);

printjson(res7);
printjson(sandbox.items.findOne({ _id: itemId }));

print('--- 3.3 ---');
// What: call `updateOne` with a plain object instead of update operators.
// Why:
// - Wrapped in try/catch so the error does not stop the rest of the script.
// Conclusion:
// - The driver throws `MongoInvalidArgumentError: Update document requires atomic operators` before the request reaches the server.
// - It protects against silent data loss: written as is, the object would replace the whole document, and `title`, `votes` and `tags` would be lost.
// - `replaceOne` with the same object would do exactly that: replace the whole document, leaving only `_id` and `status`.
printjson(sandbox.items.findOne({ _id: itemId }));

try {
  printjson(
    sandbox.items.updateOne(
      {
        _id: itemId,
      },
      {
        status: 'archived',
      },
    ),
  );
} catch (e) {
  console.error(e);
}

print('--- 3.4 ---');
// What: upsert: insert a new item when nothing matches the filter.
// Why:
// - `upsert: true` inserts a document when no document matches the filter (`matchedCount: 0`, `upsertedCount: 1`).
// - The new document is built from the filter fields plus the `$set` fields.
printjson(sandbox.items.findOne({ _id: itemId }));

printjson(
  sandbox.items.updateOne(
    {
      title: 'Export to CSV',
    },
    {
      $set: { status: 'archived' },
    },
    { upsert: true },
  ),
);

print('--- 3.5 ---');
// What: update the item and get its new state back in one operation.
// Why:
// - `returnDocument: 'after'` returns the updated document; by default `findOneAndUpdate` returns the state before the update.
// - Use it instead of `updateOne` + `findOne` when you need the result: two separate operations are not atomic,
//   and the document can be changed by someone else between them.
printjson(sandbox.items.findOne({ _id: itemId }));

printjson(
  sandbox.items.findOneAndUpdate(
    {
      _id: itemId,
    },
    {
      $set: { status: 'removed' },
    },
    { returnDocument: 'after' },
  ),
);

print('--- 3.6 ---');
// What: find the item by `_id` as an `ObjectId` and as a string.
// Conclusion:
// - The `ObjectId` finds the document; the string returns `null`, because `_id` is stored as an `ObjectId`, not a string.
// - There is no error, just an empty result, so the bug is silent: BSON types are compared strictly, with no conversion (as in 2.3).
// - URL parameters are always strings: convert them with `new ObjectId(id)` before querying.
printjson(sandbox.items.findOne({ _id: itemId }));

printjson(
  sandbox.items.findOne({
    _id: itemId.toString(),
  }),
);

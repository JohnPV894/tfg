import { getPool } from '../config/db.js';

const table = 'corebyte_dolibar.corebyte_product_reviews';
export const reviewsPageSize = 10;

export async function reviewSummaries(ids) {
  const summaries = new Map(ids.map(id => [id, {
    rating: 0, reviewsCount: 0, distribution: [0, 0, 0, 0, 0],
  }]));
  if (!ids.length) return summaries;
  const [rows] = await getPool().query(
    `SELECT product_id, rating, COUNT(*) AS count FROM ${table}
     WHERE product_id IN (?) GROUP BY product_id, rating`,
    [ids],
  );
  for (const { product_id, rating, count } of rows) {
    const summary = summaries.get(String(product_id));
    summary.distribution[rating - 1] = Number(count);
    summary.reviewsCount += Number(count);
    summary.rating += rating * Number(count);
  }
  for (const summary of summaries.values()) {
    if (summary.reviewsCount) summary.rating /= summary.reviewsCount;
  }
  return summaries;
}

export async function listReviews(id, offset) {
  const [reviews] = await getPool().execute(
    `SELECT COALESCE(u.nick, SUBSTRING_INDEX(u.name, ' ', 1)) AS author,
            r.rating, r.comment, r.updated_at AS updatedAt
     FROM ${table} r JOIN users u ON u.id = r.user_id
     WHERE r.product_id = ? AND r.comment <> ''
     ORDER BY r.updated_at DESC, r.user_id DESC LIMIT ? OFFSET ?`,
    [id, reviewsPageSize + 1, offset],
  );
  return {
    reviews: reviews.slice(0, reviewsPageSize),
    nextOffset: reviews.length > reviewsPageSize ? offset + reviewsPageSize : null,
  };
}

export async function getOwnReview(id, userId) {
  const [rows] = await getPool().execute(
    `SELECT rating, title, comment FROM ${table} WHERE product_id = ? AND user_id = ?`,
    [id, userId],
  );
  return rows[0] ?? null;
}

export async function saveReview(id, userId, rating, title, comment) {
  await getPool().execute(
    `INSERT INTO ${table} (product_id, user_id, rating, title, comment)
     VALUES (?, ?, ?, COALESCE(?, ''), ?) ON DUPLICATE KEY UPDATE rating = ?, title = COALESCE(?, title), comment = ?`,
    [id, userId, rating, title, comment, rating, title, comment],
  );
}

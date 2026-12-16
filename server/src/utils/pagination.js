exports.parsePagination = (query, defaults = { limit: 20, max: 100 }) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaults.limit, 1), defaults.max);
  return { page, limit, skip: (page - 1) * limit };
};
exports.pageMeta = ({ page, limit }, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(Math.ceil(total / limit), 1),
});

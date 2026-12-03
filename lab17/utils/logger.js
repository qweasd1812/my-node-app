const formatError = (err) => {
  if (process.env.NODE_ENV === 'development') {
    return `Oshibka: ${err.stack || err.message}`;
  }
  return `Oshibka: ${err.message}`;
};

module.exports = { formatError };

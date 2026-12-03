function validateStudent(data) {
  if (!data || !data.name || String(data.name).length < 2) {
    const err = new Error('Nekorrektnoe imya studenta');
    err.status = 400;
    throw err;
  }
  if (!data.group_name) {
    const err = new Error('Pole group_name obyazatelno');
    err.status = 400;
    throw err;
  }
}

module.exports = { validateStudent };

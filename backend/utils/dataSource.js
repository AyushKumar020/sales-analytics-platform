const db = require("../config/db");

async function getActiveDataSource() {
  const result = await db.query(
    "SELECT id FROM upload_sessions WHERE is_active = true ORDER BY uploaded_at DESC LIMIT 1"
  );

  if (result.rows.length > 0) {
    return {
      salesTable: "sales_uploaded",
      productsTable: "products_uploaded",
      regionsTable: "regions", // still master
      source: "uploaded",
    };
  }

  return {
    salesTable: "sales",
    productsTable: "products",
    regionsTable: "regions",
    source: "original",
  };
}
let activeSource = 'core'; // default

function setSource(source) {
  activeSource = source; // 'core' or 'uploaded'
}

function getSource() {
  return activeSource;
}

module.exports = {
  setSource,
  getSource
};


module.exports = { getActiveDataSource };

const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { getActiveDataSource } = require("../utils/dataSource.js");

// const source = await getActiveDataSource();
// console.log(source);

router.get("/summary", async (req, res) => {

  
  try {
  //   const source = await getActiveDataSource();
  // console.log(source);
    const { startDate, endDate, regionId, productId } = req.query;

    let conditions = [];
    let params = [];

    if (startDate && endDate) {
      params.push(startDate, endDate);
      conditions.push(`s.sale_date BETWEEN $${params.length - 1} AND $${params.length}`);
    }

    if (regionId) {
      params.push(regionId);
      conditions.push(`s.region_id = $${params.length}`);
    }

    if (productId) {
      params.push(productId);
      conditions.push(`s.product_id = $${params.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const revenueResult = await pool.query(
      `
      SELECT COALESCE(SUM(s.total_amount), 0) AS total
      FROM sales s
      ${whereClause}
      `,
      params
    );

    const topRegionResult = await pool.query(
      `
      SELECT r.name, SUM(s.total_amount) AS revenue
      FROM sales s
      JOIN regions r ON s.region_id = r.id
      ${whereClause}
      GROUP BY r.name
      ORDER BY revenue DESC
      LIMIT 1
      `,
      params
    );

    res.json({
      totalRevenue: revenueResult.rows[0].total,
      topRegion: topRegionResult.rows[0] || { name: "-", revenue: 0 },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// const { getActiveDataSource } = require("../utils/dataSource");





router.get("/monthly", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        TO_CHAR(sale_date, 'Mon YYYY') AS month,
        SUM(total_amount) AS revenue
      FROM sales
      GROUP BY month, sale_date
      ORDER BY MIN(sale_date)
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/region", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let filter = "";
    let params = [];

    if (startDate && endDate) {
      filter = "WHERE sale_date BETWEEN $1 AND $2";
      params = [startDate, endDate];
    }

    const result = await pool.query(
      `
      SELECT r.id, r.name, SUM(s.total_amount) AS revenue
      FROM sales s
      JOIN regions r ON s.region_id = r.id
      ${filter.replace("sale_date", "s.sale_date")}
      GROUP BY r.id, r.name
      ORDER BY revenue DESC
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
router.get("/region/:id/monthly", async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    let filter = "WHERE s.region_id = $1";
    let params = [id];

    if (startDate && endDate) {
      filter += " AND s.sale_date BETWEEN $2 AND $3";
      params.push(startDate, endDate);
    }

    const result = await pool.query(
      `
      SELECT 
        TO_CHAR(s.sale_date, 'Mon YYYY') AS month,
        SUM(s.total_amount) AS revenue
      FROM sales s
      ${filter}
      GROUP BY month, s.sale_date
      ORDER BY MIN(s.sale_date)
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
router.get("/product", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let filter = "";
    let params = [];

    if (startDate && endDate) {
      filter = "WHERE s.sale_date BETWEEN $1 AND $2";
      params = [startDate, endDate];
    }

    const result = await pool.query(
      `
      SELECT p.id, p.name, SUM(s.total_amount) AS revenue
      FROM sales s
      JOIN products p ON s.product_id = p.id
      ${filter}
      GROUP BY p.id, p.name
      ORDER BY revenue DESC
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/product/:id/monthly", async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    let filter = "";
    let params = [id];

    if (startDate && endDate) {
      filter = "AND s.sale_date BETWEEN $2 AND $3";
      params.push(startDate, endDate);
    }

    const result = await pool.query(
      `
      SELECT
        TO_CHAR(s.sale_date, 'Mon') AS month,
        SUM(s.total_amount) AS revenue
      FROM sales s
      WHERE s.product_id = $1
      ${filter}
      GROUP BY month
      ORDER BY MIN(s.sale_date)
      `,
      params
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});



module.exports = router;

const Product = require('../models/Product');
const { producer } = require('../kafka/producer');
const { isValid } = require('../../../helpers/isValid');
const mongoose = require('mongoose');

class ProductController {
  async list(req, res) {
    try {
      let filters = { isDeleted: false };
      if (isValid(req.query.sku)) {
        filters.sku = req.query.sku;
      }
      if (isValid(req.query.name)) {
        filters.name = { $regex: req.query.name, $options: 'i' };
      }
      if (isValid(req.query.minPrice) || isValid(req.query.maxPrice)) {
        filters.price = {};
        if (isValid(req.query.minPrice)) {
          filters.price.$gte = req.query.minPrice;
        }
        if (isValid(req.query.maxPrice)) {
          filters.price.$lte = req.query.maxPrice;
        }
      }
      if (isValid(req.query.id)) {
        filters._id = new mongoose.Types.ObjectId(req.query.id);
      }
      const aggregate = [
        { $match: filters }
      ]
      if (isValid(req.query.sortBy)) {
        const sortOrder = req.query.sortOrder === 'desc' ? -1 : 1;
        aggregate.push({ $sort: { [req.query.sortBy]: sortOrder } });
      }
      if (isValid(req.query.page) && isValid(req.query.limit)) {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        aggregate.push({ $skip: (page - 1) * limit });
        aggregate.push({ $limit: limit });
      }
      const products = await Product.aggregate(aggregate);
      return res.status(200).json({ message: 'Products retrieved', products });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  async add(req, res) {
    try {
      if (!isValid(req.body.sku) || !isValid(req.body.name) || !isValid(req.body.price) || !isValid(req.body.stock)) {
        return res.status(400).json({ error: 'SKU, name, price, and stock are required' });
      }
      req.body.createdBy = req.user?.sub || null;
      const product = new Product(req.body);
      await product.save();
      return res.status(201).json({ message: 'Product added', id: product._id });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async reserve(req, res) {
    const { sku, quantity, orderId, userId } = req.body;
    try {
      const updated = await Product.findOneAndUpdate(
        { sku, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      const success = !!updated;

      await producer.send({
        topic: 'inventory.result',
        messages: [{
          key: orderId,
          value: JSON.stringify({
            type: 'inventory.result',
            payload: { orderId, sku, success, userId }
          })
        }]
      });

      res.json({ success, remainingStock: updated ? updated.stock : null });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new ProductController();

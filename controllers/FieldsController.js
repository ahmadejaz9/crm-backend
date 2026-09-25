const Fields = require('../models/FieldsSchema');

module.exports = {
  addFieldItem: async (req, res) => {
    try {
     
      const newField = new Fields({
        type: req.body.type,
        name: req.body.name
      });
      await newField.save();
      res.status(201).json({ status: 'success', data: newField });
    } catch (err) {
      res.status(400).json({ status: 'fail', message: err.message });
    }
  },
  // Update a field item by ID
  updateFieldItem: async (req, res) => {
    try {
      const updatedField = await Fields.findByIdAndUpdate(
        req.params.id,
        { name: req.body.name, type: req.body.type },
        { new: true, runValidators: true }
      );
      if (!updatedField) {
        return res.status(404).json({ status: 'fail', message: 'Field not found' });
      }
      res.status(200).json({ status: 'success', data: updatedField });
    } catch (err) {
      res.status(400).json({ status: 'fail', message: err.message });
    }
  },
  getFieldItemsByType: async (req, res) => {
    try { 
      const fields = await Fields.find({ type: req.params.type });
      res.status(200).json({ status: 'success', data: fields });
    } catch (err) {
      res.status(400).json({ status: 'fail', message: err.message });
    }
  },
  // Get all  fields
  getAllFieldsItems: async (req, res) => {
    try {
      const fields = await Fields.find();
      res.status(200).json({ status: 'success', data: fields });
    } catch (err) {
      res.status(400).json({ status: 'fail', message: err.message });
    }
  },
  deleteFieldItem: async (req, res) => {
    try {
      await Fields.findByIdAndDelete(req.params.id);
      res.status(204).json({ status: 'success', message: 'Field deleted' });
    } catch (err) {
      res.status(400).json({ status: 'fail', message: err.message });
    }
  },
};


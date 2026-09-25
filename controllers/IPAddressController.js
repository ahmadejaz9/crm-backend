const IpAddress = require("../models/IpAddressSchema");
const ApiFeatures = require("../utils/ApiFeatures");

// Create a new IP address restriction
exports.createIpAddress = async (req, res) => {
  try {
    // Check if IP already exists
    const existingIp = await IpAddress.findOne({ address: req.body.address });
    if (existingIp) {
      return res.status(400).json({
        status: "failed",
        message: "This IP address is already registered in the system",
      });
    }

    const ipAddress = new IpAddress({
      addressName: req.body.addressName,
      address: req.body.address,
    });

    console.log('ipAddress:', ipAddress);
    const savedIpAddress = await ipAddress.save();
    console.log('savedIpAddress', savedIpAddress)

    return res.status(201).json({
      status: "success",
      data: savedIpAddress,
    });
  } catch (error) {
    console.log('error', error)
    res.status(400).json({ status: "failed", message: error.message });
  }
};

// Get all IP addresses with optional filtering, sorting, and pagination
exports.getAllIpAddresses = async (req, res) => {
  try {
    const features = new ApiFeatures(IpAddress.find(), req.query)
      .filter()
      .sort()
      .LimitFields()
      .Paginate();

    const ipAddresses = await features.query;
    const total = await IpAddress.countDocuments();

    res.status(200).json({
      status: "success",
      total,
      results: ipAddresses.length,
      data: ipAddresses,
    });
  } catch (error) {
    res.status(500).json({
      status: "fail",
      message: error.message,
    });
  }
};

// Get active IP addresses (public endpoint)
exports.getActiveIpAddresses = async (req, res) => {
  try {
    const ipAddresses = await IpAddress.find();
    
    // Return just the IP addresses as an array
    const activeIps = ipAddresses.map(ip => ip.address);
    
    res.status(200).json({
      status: "success",
      data: activeIps,
    });
  } catch (error) {
    res.status(500).json({
      status: "fail",
      message: error.message,
    });
  }
};

// Get a specific IP address by ID
exports.getIpAddressById = async (req, res) => {
  try {
    const ipAddress = await IpAddress.findById(req.params.id);
    
    if (!ipAddress) {
      return res.status(404).json({ 
        status: "failed", 
        message: "IP address not found" 
      });
    }
    
    res.status(200).json({ 
      status: "success", 
      data: ipAddress 
    });
  } catch (error) {
    return res.status(500).json({ 
      status: "failed", 
      message: error.message 
    });
  }
};

// Update an IP address by ID
exports.updateIpAddressById = async (req, res) => {
  try {
    const { addressName, address } = req.body;
    
    // Check if the new IP already exists (except for this record)
    if (address) {
      const existingIp = await IpAddress.findOne({ 
        address, 
        _id: { $ne: req.params.id } 
      });
      
      if (existingIp) {
        return res.status(400).json({
          status: "failed",
          message: "This IP address is already registered in the system",
        });
      }
    }

    const updatedIpAddress = await IpAddress.findByIdAndUpdate(
      req.params.id,
      {
        addressName,
        address,
      },
      { new: true, runValidators: true }
    );

    if (!updatedIpAddress) {
      return res.status(404).json({ 
        status: "failed", 
        message: "IP address not found" 
      });
    }

    return res.status(200).json({ 
      status: "success", 
      data: updatedIpAddress 
    });
  } catch (error) {
    return res.status(500).json({ 
      status: "failed", 
      message: error.message 
    });
  }
};

// Delete an IP address by ID
exports.deleteIpAddressById = async (req, res) => {
  try {
    const ipAddress = await IpAddress.findById(req.params.id);

    if (!ipAddress) {
      return res.status(404).json({ 
        status: "failed", 
        message: "IP address not found" 
      });
    }
    
    await IpAddress.findByIdAndDelete(req.params.id);
    
    return res.status(200).json({ 
      status: "success", 
      message: "IP address deleted successfully" 
    });
  } catch (error) {
    return res.status(500).json({ 
      status: "failed", 
      message: error.message 
    });
  }
};

// Check if an IP address exists in the database
exports.checkIpAddress = async (req, res) => {
  try {
    const { address } = req.body;
    
    if (!address) {
      return res.status(400).json({
        status: "failed",
        message: "IP address is required",
        exists: false
      });
    }
    
    // Check if the specific IP exists in the database
    const existingIp = await IpAddress.findOne({ address });
    const wildcardIp = await IpAddress.findOne({ address: '0.0.0.0' });
    const isAllowed = !!existingIp || !!wildcardIp;
    
    return res.status(200).json({
      status: "success",
      exists: isAllowed,
    });
  } catch (error) {
    return res.status(500).json({ 
      status: "failed", 
      message: error.message,
      exists: false
    });
  }
};

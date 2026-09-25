class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  // Log the error for debugging (can be replaced with a proper logging system)
  console.error('Error details:', err);
  
  // Default status code and error message for unhandled errors
  let statusCode = err.statusCode || 500;
  let errorMessage = err.message || "Something went wrong.";
  let errors = {};

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    
    // Process field-specific errors
    Object.keys(err.errors).forEach(field => {
      const error = err.errors[field];
      
      // Handle enum validation specifically
      if (error.kind === 'enum') {
        // Get the allowed values for better error messaging
        const allowedValues = error.properties?.enumValues?.join(', ') || 'valid options';
        errors[field] = `Invalid value. Please select one of the following: ${allowedValues}`;
        
        // Log technical details for backend debugging only
        console.log(`Enum validation error for ${field}:`, {
          value: error.value,
          validOptions: error.properties?.enumValues
        });
      } 
      // Handle other validation errors
      else {
        errors[field] = error.message;
      }
    });
    
    // Create a user-friendly message
    errorMessage = "There was a problem with the submitted data. Please check the form and try again.";
  }
  
  // Handle Mongoose CastError (e.g., invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    errorMessage = "Invalid data format";
    errors[err.path] = `Invalid format for ${err.path}`;
  }
  
  // Handle MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    errorMessage = "Duplicate entry";
    errors[field] = `The ${field} already exists. Please use a different value.`;
  }

  // Check if the error is operational (custom error) or a programming error
  if (err.isOperational) {
    // For operational errors, use the provided message
    statusCode = err.statusCode;
    errorMessage = err.message;
  } else if (Object.keys(errors).length === 0) {
    // For non-operational errors without specific field errors, use generic message
    console.error("Non-operational error occurred:", err);
    statusCode = 500;
    errorMessage = "Internal server error.";
  }

  // Send the response
  res.status(statusCode).json({
    status: "error",
    message: errorMessage,
    ...(Object.keys(errors).length > 0 && { errors })
  });
}

module.exports = {
  AppError,
  errorHandler,
};

class ApiFeatures {
    constructor(query, queryString) {
        this.query = query
        this.queryString = queryString
    }
    // Filteration
    filter() {
      let queryObj = { ...this.queryString };
      const excludedFields = ['page', 'limit', 'sort', 'fields'];
      excludedFields.forEach(field => delete queryObj[field]);
    
      // Advanced Filtering with gte, gt, lte, lt operators
      let queryStr = JSON.stringify(queryObj);
      queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, match => `$${match}`);
      queryObj = JSON.parse(queryStr);    

      // Handle startDate and endDate for filtering
      if (queryObj.startDate || queryObj.endDate) {
        const dateFilter = {};
        if (queryObj.startDate) dateFilter.$gte = new Date(queryObj.startDate);
        if (queryObj.endDate) dateFilter.$lte = new Date(queryObj.endDate);
    
        delete queryObj.startDate;
        delete queryObj.endDate;
    
        queryObj.createdAt = dateFilter;
      }

      if (queryObj.createdAt) {
        const createdAt = {};
        if (queryObj.createdAt.$gte) {
            createdAt.$gte = new Date(queryObj.createdAt.$gte);
            if (isNaN(createdAt.$gte.getTime())) {
                throw new Error("Invalid format for $gte in createdAt");
            }
        }
        if (queryObj.createdAt.$lte) {
            createdAt.$lte = new Date(queryObj.createdAt.$lte);
            if (isNaN(createdAt.$lte.getTime())) {
                throw new Error("Invalid format for $lte in createdAt");
            }
        }
        queryObj.createdAt = createdAt;
    }

    
      // Final query using the updated queryObj
      this.query.find(queryObj);
      return this;
    }
    

    // Sorting
    sort() {
      if(this.queryString.sort) {
        const sortBy = this.queryString.sort.split(',').join(' ');
        this.query = this.query.sort(sortBy);
      } else {
        this.query = this.query.sort('-createdAt');
      }
      return this;
    }

    //Fields Limiting
    LimitFields () {
      if (this.queryString.fields) {
        const fields = this.queryString.fields.split(',').join(' ');
        this.query = this.query.select(fields);
      } else {
        this.query = this.query.select('-__v');
      }
      return this;
    }

    // Pagination
    Paginate() {
      const page = this.queryString.page * 1 || 1;
      const limit = this.queryString.limit * 1 || 10;

      if (!this.queryString.page || !this.queryString.limit) {
        this.query = this.query.limit(0); // No limit, fetch all records
      } else {
        const skip = (page - 1) * limit;
        this.query = this.query.skip(skip).limit(limit);
      }

      return this;
    }

}
module.exports = ApiFeatures;
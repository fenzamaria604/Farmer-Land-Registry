const mongoose = require('mongoose');

const farmerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Farmer name is required'],
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
  },
  cropType: {
    type: String,
    required: [true, 'Crop type is required'],
    trim: true
  },
  plotSize: {
    type: Number,
    min: [0.01, 'Plot size must be greater than 0'],
    default: 1.0
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
      required: true
    },
    coordinates: {
      type: [Number],
      required: [true, 'Coordinates are required'],
      validate: {
        validator: function(coords) {
          return coords.length === 2 && 
                 coords[0] >= -180 && coords[0] <= 180 && // lng
                 coords[1] >= -90 && coords[1] <= 90;     // lat
        },
        message: 'Invalid coordinates: [lng, lat] expected'
      }
    }
  },
  registeredAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Create 2dsphere index for geospatial queries
farmerSchema.index({ location: '2dsphere' });

// Compound index for common queries
farmerSchema.index({ cropType: 1, registeredAt: -1 });

module.exports = mongoose.model('Farmer', farmerSchema);
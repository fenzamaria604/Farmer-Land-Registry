const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Import Farmer model
const Farmer = require('./models/Farmer');

// ========== MONGODB ATLAS CONNECTION ==========
// Use the exact same URI that worked in test-atlas.js
const MONGODB_URI = 'mongodb+srv://fenzamaria:Fenza604@cluster0.4ccltq6.mongodb.net/farmerdb';

// Connect to MongoDB with proper error handling
async function connectToMongoDB() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ Connected to MongoDB Atlas successfully!');
    console.log('📊 Database:', mongoose.connection.name);
    console.log('🔗 Host:', mongoose.connection.host);
    
    // Check if collections exist and log them
    const collections = await mongoose.connection.db.listCollections().toArray();
    if (collections.length === 0) {
      console.log('📚 No collections yet. Ready to add farmers!');
    } else {
      console.log('📚 Collections:', collections.map(c => c.name).join(', '));
    }
    
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    return false;
  }
}

// ============ ROUTES ============

// GET all farmers
app.get('/api/farmers', async (req, res) => {
  try {
    const farmers = await Farmer.find({});
    res.json(farmers);
  } catch (error) {
    console.error('Error fetching farmers:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET farmer by ID
app.get('/api/farmers/:id', async (req, res) => {
  try {
    const farmer = await Farmer.findById(req.params.id);
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer not found' });
    }
    res.json(farmer);
  } catch (error) {
    console.error('Error fetching farmer:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST new farmer
app.post('/api/farmers', async (req, res) => {
  try {
    const farmer = new Farmer(req.body);
    await farmer.save();
    res.status(201).json(farmer);
  } catch (error) {
    console.error('Error creating farmer:', error);
    res.status(400).json({ error: error.message });
  }
});

// PUT update farmer
app.put('/api/farmers/:id', async (req, res) => {
  try {
    const farmer = await Farmer.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer not found' });
    }
    res.json(farmer);
  } catch (error) {
    console.error('Error updating farmer:', error);
    res.status(400).json({ error: error.message });
  }
});

// DELETE farmer
app.delete('/api/farmers/:id', async (req, res) => {
  try {
    const farmer = await Farmer.findByIdAndDelete(req.params.id);
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer not found' });
    }
    res.json({ message: 'Farmer deleted successfully' });
  } catch (error) {
    console.error('Error deleting farmer:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET farmers nearby (radius search)
app.get('/api/farmers/nearby', async (req, res) => {
  try {
    const { lat, lng, km = 5 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ 
        error: 'Please provide lat and lng query parameters' 
      });
    }

    console.log(`🔍 Searching for farmers within ${km}km of (${lat}, ${lng})`);
    
    const farmers = await Farmer.find({
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseFloat(km) * 1000
        }
      }
    });

    console.log(`✅ Found ${farmers.length} farmers nearby`);
    res.json(farmers);
  } catch (error) {
    console.error('Error in nearby search:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET farmers in bounding box
app.get('/api/farmers/bbox', async (req, res) => {
  try {
    const { minLat, minLng, maxLat, maxLng } = req.query;
    
    if (!minLat || !minLng || !maxLat || !maxLng) {
      return res.status(400).json({ 
        error: 'Please provide minLat, minLng, maxLat, maxLng query parameters' 
      });
    }

    const farmers = await Farmer.find({
      location: {
        $geoWithin: {
          $box: [
            [parseFloat(minLng), parseFloat(minLat)],
            [parseFloat(maxLng), parseFloat(maxLat)]
          ]
        }
      }
    });

    res.json(farmers);
  } catch (error) {
    console.error('Error in bbox search:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET farmers with pagination
app.get('/api/farmers/paginated', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const farmers = await Farmer.find({})
      .skip(skip)
      .limit(limit);

    const total = await Farmer.countDocuments();

    res.json({
      farmers,
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error in pagination:', error);
    res.status(500).json({ error: error.message });
  }
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============ START SERVER ============
async function startServer() {
  // Connect to MongoDB first
  const dbConnected = await connectToMongoDB();
  
  // Start the server regardless of DB connection (but log warning)
  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📍 API endpoints:`);
    console.log(`   GET    /api/farmers`);
    console.log(`   POST   /api/farmers`);
    console.log(`   GET    /api/farmers/nearby?lat=X&lng=Y&km=Z`);
    console.log(`   GET    /api/farmers/bbox?minLat=X&minLng=Y&maxLat=Z&maxLng=W`);
    console.log(`   GET    /api/farmers/paginated?page=1&limit=20`);
    console.log(`\n🌾 Farmer Land Registry is ready!\n`);
    
    if (!dbConnected) {
      console.log('⚠️  WARNING: Database not connected!');
      console.log('   API calls will fail until database is connected.\n');
    }
  });
}

// Handle MongoDB connection events
mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB connection established');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️  MongoDB disconnected');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  try {
    await mongoose.connection.close();
    console.log('\n✅ MongoDB connection closed');
    process.exit(0);
  } catch (err) {
    console.error('Error closing MongoDB connection:', err);
    process.exit(1);
  }
});

startServer();
const mongoose = require('mongoose');

// Test connection string
const uri = 'mongodb+srv://fenzamaria:Fenza604@cluster0.4ccltq6.mongodb.net/farmerdb';

async function testConnection() {
  console.log('🔍 Testing MongoDB Atlas connection...');
  console.log(`📡 URI: mongodb+srv://fenzamaria:Fenza604@cluster0.4ccltq6.mongodb.net/farmerdb\n`);
  
  try {
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 10000,
    });
    
    console.log('✅ Connection successful!');
    console.log(`📊 Database name: ${mongoose.connection.name}`);
    console.log(`🔗 Host: ${mongoose.connection.host}`);
    
    // Try to list collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`📚 Collections: ${collections.map(c => c.name).join(', ') || '(none yet)'}`);
    
    await mongoose.connection.close();
    console.log('✅ Connection closed');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('1. Did you create the user "fenzamaria" in Atlas?');
    console.log('2. Is the password exactly "Fenza604"?');
    console.log('3. Did you whitelist your IP in Network Access?');
    console.log('4. Wait 1-2 minutes for changes to propagate');
  }
}

testConnection();
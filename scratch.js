const mongoose = require('mongoose');

const uri = "mongodb://manogar:m4juk6xuxte7jzu@ac-sm0sxxa-shard-00-00.z5cuwmw.mongodb.net:27017,ac-sm0sxxa-shard-00-01.z5cuwmw.mongodb.net:27017,ac-sm0sxxa-shard-00-02.z5cuwmw.mongodb.net:27017/?ssl=true&replicaSet=atlas-1sq6vy-shard-0&authSource=admin&appName=GenzeeHub";

async function run() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  
  const users = await db.collection('users').find({ avatarUrl: { $regex: 'pub-trailerhub.r2.dev' } }).toArray();
  console.log(`Found ${users.length} users to fix.`);

  for (const user of users) {
    const newUrl = user.avatarUrl.replace('pub-trailerhub.r2.dev', 'pub-f9bd708edb67466d892b10d6fd31f2a6.r2.dev');
    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: { avatarUrl: newUrl } }
    );
    console.log(`Fixed user ${user._id}`);
  }

  process.exit(0);
}

run();

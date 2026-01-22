const bcrypt = require('bcryptjs');

// Generate hashed password for your users
async function createUser(username, plainPassword) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);
    
    console.log('User details:');
    console.log(`Username: ${username}`);
    console.log(`Password (plain): ${plainPassword}`);
    console.log(`Password (hashed): ${hashedPassword}`);
    
    return hashedPassword;
}

// Example: Create admin user
createUser('admin', 'admin123')
    .then(hashedPassword => {
        console.log('\nAdd this to your users array in server.js:');
        console.log(`
        {
            id: 1,
            username: 'admin',
            password: '${hashedPassword}',
            role: 'admin',
            email: 'admin@server.com'
        }
        `);
    })
    .catch(console.error);
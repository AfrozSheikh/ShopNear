const fs = require('fs');
try {
  require('./src/app.js');
} catch (e) {
  fs.writeFileSync('error.txt', e.stack);
}

const Queue = require('bull');

const createQueue = (name) => {
  return new Queue(name, process.env.REDIS_URL || 'redis://localhost:6379');
};

module.exports = {
  createQueue
};

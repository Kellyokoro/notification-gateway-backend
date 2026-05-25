const { Queue } = require('bullmq')
const IORedis = require('ioredis')
require('dotenv').config()


// 1. Establish connection to Redis
const connection = new IORedis({
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    maxRetriesPerRequest: null, // Required for BullMQ
})

const notificationQueue = new Queue('notification-stream', {connection})
console.log('Redis queue initialized')

module.exports = {notificationQueue}


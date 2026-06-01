const cron = require('node-cron');
const { collectAllData } = require('../services/githubCollector');

const SCHEDULE = process.env.COLLECT_CRON || '0 * * * *';

console.log(`\n⏰ Setting up cron job: ${SCHEDULE}\n`);

const job = cron.schedule(SCHEDULE, async () => {
  console.log('\n=== Cron job triggered ===');
  try {
    const result = await collectAllData();
    if (result.success) {
      console.log('✅ Data collection successful');
    } else {
      console.error('❌ Data collection failed:', result.error);
    }
  } catch (error) {
    console.error('❌ Cron job error:', error);
  }
}, {
  scheduled: true,
  timezone: process.env.TIMEZONE || 'Asia/Shanghai'
});

job.start();

console.log('✅ Cron job started\n');

process.on('SIGTERM', () => {
  console.log('\n🛑 Stopping cron job...');
  job.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n🛑 Stopping cron job...');
  job.stop();
  process.exit(0);
});

// Run every test in Türkiye's time zone (UTC+3, no daylight saving) so that
// local-date logic is tested against a non-UTC zone, like the real learners.
module.exports = async () => {
  process.env.TZ = 'Europe/Istanbul';
};

const EventEmitter = require('events');

class UserTracker extends EventEmitter {
  trackAction(userId, action, metadata) {
    const eventPayload = {
      userId,
      action,
      timestamp: new Date().toISOString(),
      metadata,
      id: Math.random().toString(36).substring(2, 11)
    };
    this.emit('user:action', eventPayload);
  }
}

const tracker = new UserTracker();

tracker.on('user:action', (data) => {
  console.log(`Polzovatel ${data.userId} sovershil deistvie "${data.action}"`);
  console.log(`   Vremya: ${data.timestamp}`);
  console.log(`   ID sobytiya: ${data.id}`);
  console.log(`   Dop. dannye: ${JSON.stringify(data.metadata)}`);
});

tracker.trackAction(101, 'login', { ip: '192.168.1.10', browser: 'Chrome' });
tracker.trackAction(102, 'upload_lab', { lab: 12, group: '477' });
tracker.trackAction(101, 'logout', { sessionDurationSec: 320 });

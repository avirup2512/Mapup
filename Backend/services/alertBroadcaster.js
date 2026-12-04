let wss = null;

function setServer(server) {
  wss = server;
}

function broadcast(message) {
  if (!wss) {
    return;
  }

  const payload = JSON.stringify(message);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}

module.exports = {
  setServer,
  broadcast,
};

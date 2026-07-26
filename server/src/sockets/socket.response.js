function getAcknowledger(ack) {
  if (typeof ack === "function") {
    return ack;
  }

  return function ignoreResponse() {};
}

function toSocketFailure(error) {
  const statusCode = Number(error.statusCode) || 500;

  return {
    ok: false,

    code: error.code || `HTTP_${statusCode}`,

    message:
      statusCode >= 500 ? "The message could not be processed" : error.message,
  };
}

module.exports = {
  getAcknowledger,
  toSocketFailure,
};

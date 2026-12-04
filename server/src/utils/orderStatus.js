const allowedTransitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: []
};

const canTransitionOrderStatus = (currentStatus, nextStatus) => {
  return allowedTransitions[currentStatus]?.includes(nextStatus) ?? false;
};

module.exports = { canTransitionOrderStatus };
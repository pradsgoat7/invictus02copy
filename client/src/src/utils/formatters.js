export const formatNumber = (value) => {
  const numeric = Number(value ?? 0);
  return new Intl.NumberFormat("en-US").format(numeric);
};

export const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleString();
};

export const formatPercent = (value) => `${Number(value ?? 0).toFixed(1)}%`;

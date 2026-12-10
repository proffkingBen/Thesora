export function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ERR_NETWORK")
    return "Cannot reach the server. Please check your connection.";
  if (error.code === "ECONNABORTED")
    return "The request took too long. Please try again.";
  return "Something went wrong. Please try again.";
}

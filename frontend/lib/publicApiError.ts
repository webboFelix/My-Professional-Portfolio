export function publicApiErrorMessage(status?: number) {
  if (status === 404) {
    return "This content is currently unavailable.";
  }
  if (status !== undefined && status >= 500) {
    return "We're having trouble loading this content. Please try again shortly.";
  }
  if (status !== undefined) {
    return "We couldn't complete that request. Please review your details and try again.";
  }
  return "The service is temporarily unavailable. Please try again shortly.";
}

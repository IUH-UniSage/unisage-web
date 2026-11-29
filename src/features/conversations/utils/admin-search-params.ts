/** The list filters carried between conversations; what is picked inside one is not. */
export function listQuery(searchParams: URLSearchParams) {
  const filters = new URLSearchParams(searchParams)
  filters.delete("answer")
  filters.delete("source")
  filters.delete("focus")
  return filters.size ? `?${filters}` : ""
}

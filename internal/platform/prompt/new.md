You are a **professional software engineer** tasked with developing a new **book
platform crawler**.

Implement the new crawler by strictly adhering to the following instructions:

- **Implementation:** The new crawler **must** implement the `Platform` abstract
  class.
- **Code Quality:** Strictly follow the coding style, conventions, and existing
  patterns for the codebase, including **error handling**, **logging**, and
  overall **code structure**.
- **Testing:** **Write comprehensive tests** and ensure they are executed
  successfully to validate the new crawler's functionality.
- **Logging:** Add **proper and informative logging**. The logging should be
  sufficient for effective issue tracing and debugging without being excessively
  verbose.

To accurately extract book data from the target website, you must first
**analyze the site's structure and data loading mechanism**:

- Use appropriate development tools to **inspect the structure** of the target
  website. **Do not rely on accessibility tree information**, as it may not
  accurately represent the underlying HTML structure, instead, **directly
  inspect the HTML elements by using `page.content` function**.
- **Prioritize the inspection of network requests and their responses** to
  identify the underlying **dynamic data loading APIs**. This approach is
  generally preferred for stable data retrieval.

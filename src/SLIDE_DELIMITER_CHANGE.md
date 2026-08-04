# Slide Delimiter Change

## Overview

We've changed the slide delimiter in our markdown parsing system from `---` to `<!-- SLIDE -->`. This document explains the reason for this change and provides guidance on updating your existing slide decks.

## Why the Change?

The previous delimiter `---` is also the standard Markdown syntax for a horizontal rule. This dual usage could cause confusion and conflicts when users wanted to include actual horizontal rules in their slides without creating a new slide.

The new delimiter `<!-- SLIDE -->` offers several advantages:

1. **Clear Semantics**: The HTML comment format clearly indicates its purpose as a slide separator
2. **No Conflicts**: It doesn't interfere with any standard Markdown syntax
3. **Improved Readability**: It's more descriptive and easier to understand in the source file
4. **Future Extensibility**: HTML comments can be extended to include additional metadata if needed

## How to Update Existing Slides

### Automatic Migration

We've provided a migration utility to help you convert your existing slide decks. You can use this utility in two ways:

1. **Web Interface**: Visit `/migration-example.html` in your browser, paste your existing content, and click "Migrate to New Format"

2. **Programmatic Usage**:
   ```typescript
   import { MarkdownParserService } from './services/MarkdownParserService';

   // Convert content from old format to new format
   const newContent = MarkdownParserService.migrateFromDashDelimiter(oldContent);
   ```

### Manual Updates

If you prefer to update your slides manually, simply replace each standalone `---` that was used as a slide separator with `<!-- SLIDE -->`.

Be careful to only replace the separators (three dashes on their own line), not horizontal rules that are part of your slide content.

## Example

### Before:

```markdown
# First Slide

Content for the first slide

---

# Second Slide

Content for the second slide

This slide has a horizontal rule below:
----------

Still part of the second slide
```

### After:

```markdown
# First Slide

Content for the first slide

<!-- SLIDE -->

# Second Slide

Content for the second slide

This slide has a horizontal rule below:
----------

Still part of the second slide
```

## Questions or Issues?

If you encounter any problems with this change or the migration utility, please reach out to the development team for assistance.

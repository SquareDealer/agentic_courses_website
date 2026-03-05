-- Add case-insensitive unique constraint on course title (trimmed, lowercased)
CREATE UNIQUE INDEX "idx_courses_title_lower" ON "courses" (lower(trim("title")));

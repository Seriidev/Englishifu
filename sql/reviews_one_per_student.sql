-- One review per student per tutor (profile or lesson).
-- Keep the newest review when duplicates already exist.

DELETE FROM reviews
WHERE id IN (
  SELECT id
  FROM (
    SELECT
      id,
      ROW_NUMBER() OVER (
        PARTITION BY student_id, tutor_id
        ORDER BY created_at DESC, id DESC
      ) AS rn
    FROM reviews
  ) ranked
  WHERE rn > 1
);

DROP INDEX IF EXISTS idx_reviews_one_profile_per_student;

CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_one_per_student_tutor
  ON reviews (student_id, tutor_id);

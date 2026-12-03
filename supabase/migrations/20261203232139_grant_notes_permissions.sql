GRANT USAGE ON SCHEMA notes_manager TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE notes_manager.notes TO service_role;

-- First create a sequence for the ID
CREATE SEQUENCE users_seq
    START WITH 1
    INCREMENT BY 1
    NOCACHE
    NOCYCLE;

-- Then create the table
CREATE TABLE users (
    id NUMBER PRIMARY KEY,
    student_id VARCHAR2(7) UNIQUE NOT NULL,
    first_name VARCHAR2(50) NOT NULL,
    middle_name VARCHAR2(50),
    last_name VARCHAR2(50) NOT NULL,
    email VARCHAR2(100) NOT NULL,
    password VARCHAR2(255) NOT NULL,
    login_attempts NUMBER DEFAULT 0,
    last_login_attempt TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_student_id CHECK (REGEXP_LIKE(student_id, '^\d{2}-\d{4}$'))
);

-- Create a trigger to automatically populate the ID
CREATE OR REPLACE TRIGGER users_bir 
BEFORE INSERT ON users 
FOR EACH ROW
BEGIN
    SELECT users_seq.NEXTVAL
    INTO :new.id
    FROM dual;
END;
/



-- Add 10 Fake TAs with random schedules
-- Run this in your Supabase SQL Editor

DO $$
DECLARE
    i INT;
    new_ta_id UUID;
    -- Predefined arrays for random selection
    first_names TEXT[] := ARRAY['fathy', 'meow', 'gamaaal', 'bora3y', 'hamaadaa', '3ezat', 'ismailll', 'noooour', 'Youuussef', 'Hassssan', 'Marrriam', 'Salllma', 'Khallled', 'Mooona', 'Taaarek'];
    last_names TEXT[] := ARRAY['Ali', 'Ibrahim', 'Hassan', 'Mahmoud', 'Saad', 'Fathy', 'Nasser', 'Hussein', 'Salem', 'Farouk', 'Abdelrahman', 'Elsayed', 'Kamel'];
    majors TEXT[] := ARRAY['CS', 'CS', 'CS', 'CS', 'CS', 'CS', 'CS']; -- Weighted to have more CS TAs
    days TEXT[] := ARRAY['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
    course_types TEXT[] := ARRAY['Lecture', 'Lab', 'Tutorial'];
    locations TEXT[] := ARRAY['C.201', 'A.202', 'H.15', 'B.101', 'Online', 'Lab 3', 'C.301'];
    courses TEXT[] := ARRAY['Algorithms', 'Data Structures', 'Database', 'Networks', 'Operating Systems', 'AI', 'Machine Learning', 'Web Dev', 'Software Engineering', 'Computer Graphics'];
    
    -- Variables for loop
    random_firstName TEXT;
    random_lastName TEXT;
    random_major TEXT;
    random_day TEXT;
    random_email TEXT;
    random_auth_id UUID;
    
    j INT;
    schedule_day TEXT;
    schedule_slot INT;
    schedule_course TEXT;
    schedule_type TEXT;
    schedule_loc TEXT;
    
BEGIN
    FOR i IN 1..10 LOOP
        -- 1. diverse random selection
        random_firstName := first_names[1 + floor(random() * array_length(first_names, 1))::int];
        random_lastName := last_names[1 + floor(random() * array_length(last_names, 1))::int];
        random_major := majors[1 + floor(random() * array_length(majors, 1))::int];
        random_day := days[1 + floor(random() * 6)::int];
        -- Unique email with timestamp to avoid collision if run multiple times
        random_email := lower(random_firstName) || '.' || lower(random_lastName) || floor(random() * 1000)::text || '_' || floor(extract(epoch from now()))::text || '@giu-uni.de';
        random_auth_id := uuid_generate_v4();
        
        -- 2. Insert TA
        INSERT INTO users (
            auth_id,
            email,
            name,
            role,
            major,
            max_assignments,
            day_off,
            target_workload,
            total_workload_points
        ) VALUES (
            random_auth_id,
            random_email,
            random_firstName || ' ' || random_lastName,
            'ta',
            random_major::major_enum,
            10,
            random_day,
            14.0,
            0.0
        ) RETURNING id INTO new_ta_id;
        
        -- 3. Insert Random Schedules (3 to 6 slots per TA)
        FOR j IN 1..(4 + floor(random() * 4)::int) LOOP
            -- Try to insert a schedule slot
            -- We wrap in a block to catch unique constraint violations (same slot)
            BEGIN
                schedule_day := days[1 + floor(random() * 6)::int];
                schedule_slot := 1 + floor(random() * 6)::int; -- Slots 1-6
                schedule_course := courses[1 + floor(random() * array_length(courses, 1))::int];
                schedule_type := course_types[1 + floor(random() * array_length(course_types, 1))::int];
                schedule_loc := locations[1 + floor(random() * array_length(locations, 1))::int];
                
                INSERT INTO ta_schedules (
                    ta_id,
                    day_of_week,
                    slot_number,
                    course_name,
                    course_type,
                    location
                ) VALUES (
                    new_ta_id,
                    schedule_day,
                    schedule_slot,
                    schedule_course,
                    schedule_type,
                    schedule_loc
                );
            EXCEPTION WHEN unique_violation THEN
                -- Ignore duplicate slots and continue
            END;
        END LOOP;
    END LOOP;
END $$;

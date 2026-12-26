-- Subjects and links to official websites, so the app is useful from the first day. Admins manage these afterwards.

insert into public.subjects (name, position) values
    ('Maths', 1), ('Physics', 2), ('Chemistry', 3), ('Biology', 4), ('Social studies', 5),
    ('English', 6), ('Telugu', 7), ('Hindi', 8), ('Computers', 9), ('Other', 10);

insert into public.resources (title, description, kind, url, source_name, permission_note, checked_on, review_by, published)
values
    ('NCERT textbooks', 'Official textbooks for Classes 1 to 12.', 'pdf',
     'https://ncert.nic.in/textbook.php', 'NCERT', 'Link to the official site only', '2026-12-26', '2027-06-26', true),
    ('DIKSHA', 'School lessons matched to the curriculum, in many Indian languages.', 'website',
     'https://diksha.gov.in/', 'Ministry of Education', 'Link to the official site only', '2026-12-26', '2027-06-26', true),
    ('SWAYAM', 'Free online courses from Class 9 to postgraduate level.', 'website',
     'https://swayam.gov.in/', 'Ministry of Education', 'Link to the official site only', '2026-12-26', '2027-06-26', true),
    ('NPTEL', 'Engineering and science courses from the IITs and IISc.', 'video',
     'https://nptel.ac.in/', 'NPTEL', 'Link to the official site only', '2026-12-26', '2027-06-26', true),
    ('National Digital Library of India', 'Free learning resources from Indian institutions.', 'website',
     'https://ndl.iitkgp.ac.in/', 'IIT Kharagpur', 'Link to the official site only', '2026-12-26', '2027-06-26', true),
    ('Khan Academy', 'Free lessons and practice in maths and science.', 'video',
     'https://www.khanacademy.org/', 'Khan Academy', 'Link to the official site only', '2026-12-26', '2027-06-26', true);

insert into public.opportunities (kind, title, organisation, eligibility, fee, url, source_name, checked_on, published)
values
    ('scholarship', 'National Scholarship Portal', 'Government of India',
     'Central and state scholarships. Check each scheme on the portal.', 'Free',
     'https://scholarships.gov.in/', 'National Scholarship Portal', '2026-12-26', true),
    ('job', 'National Career Service', 'Ministry of Labour and Employment',
     'Jobs, job fairs and career guidance for all job seekers.', 'Free',
     'https://www.ncs.gov.in/', 'National Career Service', '2026-12-26', true),
    ('internship', 'National Internship Portal', 'AICTE, Ministry of Education',
     'Government and private internships for students. Check each listing on the portal.', 'Free',
     'https://internship.aicte-india.org/', 'AICTE', '2026-12-26', true);

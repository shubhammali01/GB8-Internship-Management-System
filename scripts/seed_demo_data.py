"""
GB8 Internship Management System - Safe Idempotent Demo Seeder
Seeds or updates the active database (SQLite or MySQL) with realistic fictional demo records.
Never destroys existing data, never overwrites existing user passwords, and never duplicates rows.
"""
import os
import sys
import datetime

# Ensure project root is in sys.path
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from werkzeug.security import generate_password_hash
from config import Config
from backend.database.db import detect_engine, _get_sqlite_path

def seed_demo_data():
    engine = detect_engine()
    print(f"==================================================")
    print(f"  GB8 IMS - Idempotent Demo Data Seeder")
    print(f"  Active Engine: {engine.upper()}")
    print(f"  Timestamp:     {datetime.datetime.now().isoformat()}")
    print(f"==================================================")

    stats = {
        'users': {'created': 0, 'existing': 0},
        'students': {'created': 0, 'existing': 0},
        'companies': {'created': 0, 'existing': 0},
        'internships': {'created': 0, 'existing': 0},
        'applications': {'created': 0, 'existing': 0},
        'placements': {'created': 0, 'existing': 0},
        'certificates': {'created': 0, 'existing': 0},
        'notifications': {'created': 0, 'existing': 0}
    }

    if engine == 'sqlite':
        import sqlite3
        sqlite_path = _get_sqlite_path()
        os.makedirs(os.path.dirname(sqlite_path), exist_ok=True)
        print(f"[DB] Target database file: {sqlite_path}")

        conn = sqlite3.connect(sqlite_path)
        conn.row_factory = sqlite3.Row

        # Ensure all tables exist using schema_sqlite.sql if empty, plus migrations
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users';")
        if not cursor.fetchone():
            schema_file = os.path.join(PROJECT_ROOT, 'backend', 'database', 'schema_sqlite.sql')
            if os.path.exists(schema_file):
                print(f"[DB] Initializing SQLite tables from {schema_file}...")
                with open(schema_file, 'r', encoding='utf-8') as f:
                    cursor.executescript(f.read())
                conn.commit()

        # Apply structural migrations
        from backend.database.migrations import apply_sqlite_migrations
        apply_sqlite_migrations(conn)

        def query_one(sql, params=()):
            sql = sql.replace('%s', '?')
            cur = conn.cursor()
            cur.execute(sql, params)
            row = cur.fetchone()
            return dict(row) if row else None

        def execute(sql, params=()):
            sql = sql.replace('%s', '?')
            cur = conn.cursor()
            cur.execute(sql, params)
            conn.commit()
            return cur.lastrowid

    else:
        # MySQL Engine
        import pymysql
        from pymysql.cursors import DictCursor
        conn = pymysql.connect(
            host=Config.MYSQL_HOST,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            database=Config.MYSQL_DB,
            port=Config.MYSQL_PORT,
            cursorclass=DictCursor,
            autocommit=True,
            charset='utf8mb4'
        )

        def query_one(sql, params=()):
            with conn.cursor() as cur:
                cur.execute(sql, params)
                return cur.fetchone()

        def execute(sql, params=()):
            with conn.cursor() as cur:
                cur.execute(sql, params)
                return cur.lastrowid

    try:
        # Standard Passwords
        admin_pw = generate_password_hash("Admin@123")
        student_pw = generate_password_hash("Student@123")
        company_pw = generate_password_hash("Company@123")

        # 1. Users Dataset (Admin + 12 Students + 8 Companies)
        demo_users = [
            # Admin
            ('admin@ims.com', 'IMS Administrator', admin_pw, 'admin', 1),
            # 12 Students
            ('student@ims.com', 'Arjun Sharma', student_pw, 'student', 1),
            ('priya@student.com', 'Priya Patel', student_pw, 'student', 1),
            ('rahul@student.com', 'Rahul Verma', student_pw, 'student', 1),
            ('sneha@student.com', 'Sneha Joshi', student_pw, 'student', 1),
            ('rohan@student.com', 'Rohan Mehta', student_pw, 'student', 1),
            ('ananya@student.com', 'Ananya Gupta', student_pw, 'student', 1),
            ('vikram@student.com', 'Vikram Singh', student_pw, 'student', 1),
            ('meera@student.com', 'Meera Nambiar', student_pw, 'student', 1),
            ('aditya@student.com', 'Aditya Roy', student_pw, 'student', 1),
            ('divya@student.com', 'Divya Menon', student_pw, 'student', 1),
            ('kabir@student.com', 'Kabir Das', student_pw, 'student', 1),
            ('tanya@student.com', 'Tanya Kapoor', student_pw, 'student', 1),
            # 8 Companies
            ('company@ims.com', 'TechNova Solutions', company_pw, 'company', 1),
            ('company2@ims.com', 'DataSphere Analytics', company_pw, 'company', 1),
            ('company3@ims.com', 'GreenLeaf Studios', company_pw, 'company', 1),
            ('cloudforge@ims.com', 'CloudForge Systems', company_pw, 'company', 1),
            ('apex@ims.com', 'Apex Quant Labs', company_pw, 'company', 1),
            ('cyphersec@ims.com', 'CypherSec Technologies', company_pw, 'company', 1),
            ('pulse@ims.com', 'Pulse Dynamics', company_pw, 'company', 1),
            ('brightpath@ims.com', 'BrightPath Digital', company_pw, 'company', 1),
        ]

        user_id_map = {}
        for email, name, pwd, role, active in demo_users:
            existing = query_one("SELECT id, is_active FROM users WHERE email = %s", (email,))
            if existing:
                user_id_map[email] = existing['id']
                stats['users']['existing'] += 1
                # Ensure demo accounts remain active
                if not existing['is_active']:
                    execute("UPDATE users SET is_active = 1 WHERE id = %s", (existing['id'],))
            else:
                new_id = execute(
                    "INSERT INTO users (name, email, password, role, is_active) VALUES (%s, %s, %s, %s, %s)",
                    (name, email, pwd, role, active)
                )
                user_id_map[email] = new_id
                stats['users']['created'] += 1

        # 2. Students Dataset (12 profiles)
        student_records = [
            ('student@ims.com', 'BCA2024001', '9876543210', 'Government College of Science & Tech', 'BCA', '3rd Year',
             'HTML5, CSS3, JavaScript, Python, MySQL, Git', 'Sector 12, Chandigarh'),
            ('priya@student.com', 'BCA2024002', '8765432109', 'Pune Institute of Technology', 'BCA', '2nd Year',
             'Figma, UI Design, Wireframing, CSS3, Prototyping', 'Kothrud, Pune'),
            ('rahul@student.com', 'BCA2024003', '7654321098', 'Delhi Technological Institute', 'BCA', '3rd Year',
             'Python, Flask, PostgreSQL, Docker, Redis', 'Dwarka, New Delhi'),
            ('sneha@student.com', 'BCA2024004', '6543210987', 'Mumbai University of Engineering', 'MCA', '1st Year',
             'Node.js, Express, MongoDB, Vue.js, Docker', 'Andheri, Mumbai'),
            ('rohan@student.com', 'BCA2024005', '5432109876', 'Ahmedabad College of Computer Applications', 'BSc CS', '3rd Year',
             'C++, Python, Machine Learning, TensorFlow, SQL', 'Satellite, Ahmedabad'),
            ('ananya@student.com', 'BTECH202401', '9811223344', 'Hyderabad Institute of Tech & Science', 'B.Tech CS', '3rd Year',
             'Python, Pandas, Scikit-learn, SQL, Power BI', 'Madhapur, Hyderabad'),
            ('vikram@student.com', 'BTECH202402', '9822334455', 'Chandigarh University of Engineering', 'B.Tech IT', '4th Year',
             'Linux, Docker, Kubernetes, AWS, Bash, Git', 'Mohali, Punjab'),
            ('meera@student.com', 'BDES202401', '9833445566', 'National Design Institute', 'B.Des', '3rd Year',
             'Figma, Illustrator, Adobe XD, Design Systems, Typography', 'Bandra, Mumbai'),
            ('aditya@student.com', 'MCA202401', '9844556677', 'Kolkata Engineering College', 'MCA', '2nd Year',
             'React, TypeScript, Next.js, Tailwind, REST APIs', 'Salt Lake, Kolkata'),
            ('divya@student.com', 'BSC202401', '9855667788', 'Chennai Mathematical Institute', 'BSc Statistics', '3rd Year',
             'R, Python, Probability, Quantitative Models, SQL', 'Adyar, Chennai'),
            ('kabir@student.com', 'BTECH202403', '9866778899', 'IIT Kanpur Technical Extension', 'B.Tech CS', '3rd Year',
             'C, Network Security, Wireshark, Cryptography, Python', 'Kalyanpur, Kanpur'),
            ('tanya@student.com', 'BBA202401', '9877889900', 'Symbiosis Center for Management', 'BBA Analytics', '3rd Year',
             'Market Research, Excel, SEO, Google Analytics, Power BI', 'Viman Nagar, Pune'),
        ]

        student_id_map = {}
        for email, roll, mob, coll, crs, yr, sk, addr in student_records:
            u_id = user_id_map.get(email)
            if not u_id:
                continue
            existing = query_one("SELECT id FROM students WHERE user_id = %s", (u_id,))
            if existing:
                student_id_map[email] = existing['id']
                stats['students']['existing'] += 1
            else:
                s_id = execute(
                    """INSERT INTO students (user_id, roll_no, mobile, college, course, year, skills, address)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
                    (u_id, roll, mob, coll, crs, yr, sk, addr)
                )
                student_id_map[email] = s_id
                stats['students']['created'] += 1

        # 3. Companies Dataset (8 companies)
        company_records = [
            ('company@ims.com', 'TechNova Solutions', '040-40123456', 'https://technova.example.com', 'Information Technology',
             'HITEC City, Hyderabad, Telangana',
             'TechNova is a premier software engineering firm delivering scalable cloud architectures, enterprise web applications, and digital platforms.'),
            ('company2@ims.com', 'DataSphere Analytics', '0124-5012678', 'https://datasphere.example.com', 'Data & AI Services',
             'Cyber City, Gurugram, Haryana',
             'DataSphere is an industry-leading data intelligence and machine learning analytics provider empowering global enterprise decision-making.'),
            ('company3@ims.com', 'GreenLeaf Studios', '022-67890123', 'https://greenleaf.example.com', 'Digital Design & UX',
             'Bandra Kurla Complex, Mumbai, Maharashtra',
             'GreenLeaf Studios is an award-winning digital experience studio creating world-class UI/UX design systems and consumer applications.'),
            ('cloudforge@ims.com', 'CloudForge Systems', '080-33445566', 'https://cloudforge.example.com', 'Cloud & DevOps',
             'Indiranagar, Bengaluru, Karnataka',
             'CloudForge delivers resilient microservices, Kubernetes infrastructure automation, and high-performance backend pipelines.'),
            ('apex@ims.com', 'Apex Quant Labs', '022-88990011', 'https://apexquant.example.com', 'FinTech & Quant',
             'Nariman Point, Mumbai, Maharashtra',
             'Apex Quant Labs engineers algorithmic trading platforms, financial models, and high-frequency risk analytics systems.'),
            ('cyphersec@ims.com', 'CypherSec Technologies', '020-22334455', 'https://cyphersec.example.com', 'Cybersecurity',
             'Koregaon Park, Pune, Maharashtra',
             'CypherSec provides enterprise vulnerability assessments, penetration testing, and automated security orchestration.'),
            ('pulse@ims.com', 'Pulse Dynamics', '044-66778899', 'https://pulsedynamics.example.com', 'Mobile & HealthTech',
             'T. Nagar, Chennai, Tamil Nadu',
             'Pulse Dynamics crafts intuitive cross-platform mobile apps and connected digital health monitoring solutions.'),
            ('brightpath@ims.com', 'BrightPath Digital', '0120-9988776', 'https://brightpath.example.com', 'Growth & Marketing',
             'Sector 62, Noida, Uttar Pradesh',
             'BrightPath is a growth marketing consultancy specializing in product analytics, conversion optimization, and brand narrative.'),
        ]

        company_id_map = {}
        for email, cname, ph, web, ind, addr, desc in company_records:
            u_id = user_id_map.get(email)
            if not u_id:
                continue
            existing = query_one("SELECT id FROM companies WHERE user_id = %s", (u_id,))
            if existing:
                company_id_map[cname] = existing['id']
                stats['companies']['existing'] += 1
            else:
                c_id = execute(
                    """INSERT INTO companies (user_id, company_name, phone, website, industry, address, description)
                       VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                    (u_id, cname, ph, web, ind, addr, desc)
                )
                company_id_map[cname] = c_id
                stats['companies']['created'] += 1

        # 4. Internships Dataset (16 listings across 4 categories)
        internship_listings = [
            ('TechNova Solutions', 'Full-Stack Web Development Intern',
             'Collaborate with our web engineering team to build responsive, accessible web portals. You will develop backend REST APIs in Python/Flask, integrate modern frontend components, and participate in code reviews.',
             'HTML5, CSS3, JavaScript, Python, REST APIs, Git', '3 Months', 'Hyderabad (Hybrid)',
             '2026-10-01', '2026-12-31', '2026-09-30', '₹12,000/month', 3, 'Software Development', 'active'),

            ('CloudForge Systems', 'Python Backend Engineering Intern',
             'Join our core backend infrastructure division to architect robust microservices, optimize database queries, and implement secure session authentication workflows.',
             'Python, Flask, MySQL, Database Indexing, Git', '3 Months', 'Bengaluru (Remote)',
             '2026-10-15', '2027-01-15', '2026-10-05', '₹15,000/month', 2, 'Software Development', 'active'),

            ('DataSphere Analytics', 'Data Science & Machine Learning Intern',
             'Assist our analytics team in preprocessing big datasets, developing classification and regression models in Python, and generating actionable visualizations for leadership.',
             'Python, Pandas, NumPy, Scikit-learn, SQL', '4 Months', 'Gurugram (Hybrid)',
             '2026-10-01', '2027-01-31', '2026-09-28', '₹16,000/month', 2, 'Data & AI', 'active'),

            ('GreenLeaf Studios', 'UI/UX & Product Interaction Design Intern',
             'Create user flows, interactive prototypes in Figma, and design systems for enterprise SaaS applications. Work closely with product managers and engineers on usability.',
             'Figma, User Research, Prototyping, Design Systems', '3 Months', 'Mumbai (On-site)',
             '2026-10-01', '2026-12-31', '2026-09-30', '₹10,000/month', 2, 'Design', 'active'),

            ('Apex Quant Labs', 'Quantitative Financial Analytics Intern',
             'Build mathematical models, analyze financial time-series data using Python, and develop algorithmic backtesting modules for financial markets.',
             'Python, Statistics, Time-Series Analysis, SQL', '3 Months', 'Mumbai (Hybrid)',
             '2026-10-10', '2027-01-10', '2026-10-01', '₹18,000/month', 2, 'Data & AI', 'active'),

            ('Pulse Dynamics', 'Cross-Platform Mobile App Developer Intern',
             'Develop and maintain fluid mobile applications for iOS and Android using Flutter or React Native. Integrate secure client-side storage and background sync APIs.',
             'Flutter, React Native, Mobile UX, REST APIs', '2 Months', 'Chennai (Remote)',
             '2026-11-01', '2026-12-31', '2026-10-20', '₹10,000/month', 2, 'Software Development', 'active'),

            ('CypherSec Technologies', 'Cybersecurity & Vulnerability Assessment Intern',
             'Conduct vulnerability scans, inspect network traffic logs, and assist senior analysts in penetration testing web applications to identify security flaws.',
             'Network Security, Linux, Wireshark, OWASP Top 10, Python', '3 Months', 'Pune (Hybrid)',
             '2026-10-15', '2027-01-15', '2026-10-05', '₹14,000/month', 2, 'Software Development', 'active'),

            ('BrightPath Digital', 'Growth Marketing & Product Analytics Intern',
             'Analyze customer acquisition funnels, draft search engine optimization strategies, and build interactive conversion dashboards using Google Analytics and Power BI.',
             'Google Analytics, Power BI, SEO, Content Strategy', '2 Months', 'Noida (Remote)',
             '2026-10-15', '2026-12-15', '2026-10-08', '₹9,000/month', 2, 'Business & Marketing', 'active'),

            ('CloudForge Systems', 'Cloud Infrastructure & DevOps Automation Intern',
             'Automate application deployment pipelines using Docker, GitHub Actions, and Linux shell scripts. Monitor system uptime and manage cloud server configurations.',
             'Docker, Linux, CI/CD, Bash, Cloud Fundamentals', '3 Months', 'Bengaluru (On-site)',
             '2026-11-01', '2027-01-31', '2026-10-25', '₹14,000/month', 1, 'Software Development', 'active'),

            ('DataSphere Analytics', 'Computer Vision & Deep Learning Intern',
             'Train convolutional neural networks for object detection and image classification tasks. Experiment with PyTorch and optimize model inference on embedded devices.',
             'Python, PyTorch, OpenCV, Deep Learning, Linear Algebra', '4 Months', 'Gurugram (On-site)',
             '2026-10-01', '2027-01-31', '2026-09-25', '₹18,000/month', 1, 'Data & AI', 'active'),

            ('GreenLeaf Studios', 'Brand Identity & Visual Communications Intern',
             'Produce brand guidelines, illustrative icon sets, and presentation decks for premier digital clients. Collaborate on digital brand storytelling.',
             'Illustrator, Photoshop, Typography, Brand Identity', '2 Months', 'Mumbai (On-site)',
             '2026-10-15', '2026-12-15', '2026-10-10', '₹8,000/month', 1, 'Design', 'active'),

            ('Apex Quant Labs', 'Business Intelligence & SQL Modeling Intern',
             'Design dimensional database models, draft complex SQL aggregation queries, and develop automated executive reporting dashboards.',
             'SQL, Data Warehousing, Power BI, Excel Modeling', '3 Months', 'Mumbai (Remote)',
             '2026-11-01', '2027-01-31', '2026-10-20', '₹12,000/month', 2, 'Business & Marketing', 'active'),

            ('TechNova Solutions', 'Frontend Engineer Intern (React/Vanilla JS)',
             'Translate UI wireframes into responsive, high-performance web interfaces. Optimize DOM rendering performance and implement accessible semantic components.',
             'JavaScript, HTML5, CSS3, React, Web Accessibility', '3 Months', 'Hyderabad (On-site)',
             '2026-10-15', '2027-01-15', '2026-10-05', '₹11,000/month', 2, 'Software Development', 'active'),

            ('DataSphere Analytics', 'Natural Language Processing (NLP) Intern',
             'Work with text tokenization, sentiment analysis, and transformer-based language models to extract key insights from unstructured corporate documents.',
             'Python, HuggingFace, Transformers, NLTK, SQL', '3 Months', 'Gurgaon (Remote)',
             '2026-11-01', '2027-01-31', '2026-10-22', '₹16,000/month', 1, 'Data & AI', 'active'),

            ('BrightPath Digital', 'Digital Product Strategy & Operations Intern',
             'Conduct competitive intelligence benchmarking, gather student user feedback, and synthesize feature requirement documents for web products.',
             'Product Strategy, Agile, User Interviews, Documentation', '2 Months', 'Noida (Hybrid)',
             '2026-11-01', '2026-12-31', '2026-10-25', '₹10,000/month', 1, 'Business & Marketing', 'active'),

            ('TechNova Solutions', 'Database Architecture & API Optimization Intern',
             'Audit slow database query execution plans, design normalization schemes, and build high-throughput REST API endpoints in Python.',
             'MySQL, Query Profiling, Python, Index Optimization', '3 Months', 'Hyderabad (Remote)',
             '2026-10-20', '2027-01-20', '2026-10-10', '₹13,000/month', 2, 'Software Development', 'active')
        ]

        internship_id_map = {}
        for cname, title, desc, sk, dur, loc, s_dt, e_dt, d_line, stpd, open_cnt, cat, stat in internship_listings:
            c_id = company_id_map.get(cname)
            if not c_id:
                continue
            existing = query_one(
                "SELECT id FROM internships WHERE company_id = %s AND title = %s",
                (c_id, title)
            )
            if existing:
                internship_id_map[title] = existing['id']
                stats['internships']['existing'] += 1
            else:
                i_id = execute(
                    """INSERT INTO internships (company_id, title, description, skills, duration, location, start_date, end_date, application_deadline, stipend, openings, category, status)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                    (c_id, title, desc, sk, dur, loc, s_dt, e_dt, d_line, stpd, open_cnt, cat, stat)
                )
                internship_id_map[title] = i_id
                stats['internships']['created'] += 1

        # 5. Applications Dataset (32 applications with varied statuses)
        application_records = [
            ('student@ims.com', 'Full-Stack Web Development Intern', 'I am a 3rd year BCA student with practical knowledge of HTML, CSS, JavaScript, and Python. I have built full-stack projects and look forward to contributing at TechNova.', 'approved', None, '2026-09-01 10:00:00'),
            ('student@ims.com', 'Data Science & Machine Learning Intern', 'Passionate about machine learning and data modeling with Python and Pandas. Excited to learn from DataSphere data engineers.', 'pending', None, '2026-09-05 11:00:00'),
            ('priya@student.com', 'Full-Stack Web Development Intern', 'Applied with portfolio of modern responsive layouts.', 'rejected', 'Candidate lacks required experience in production backend APIs.', '2026-09-02 09:00:00'),
            ('priya@student.com', 'UI/UX & Product Interaction Design Intern', 'Passionate about user experience design. I regularly design interactive prototypes in Figma for college initiatives.', 'approved', None, '2026-09-04 15:00:00'),
            ('rahul@student.com', 'Python Backend Engineering Intern', 'Backend development enthusiast with experience designing REST endpoints in Python and MySQL.', 'approved', None, '2026-09-03 10:00:00'),
            ('rahul@student.com', 'Cybersecurity & Vulnerability Assessment Intern', 'Strong foundation in networking, Linux command-line, and ethical hacking fundamentals.', 'pending', None, '2026-09-07 12:00:00'),
            ('sneha@student.com', 'UI/UX & Product Interaction Design Intern', 'Specialized in UI/UX research and design systems.', 'approved', None, '2026-09-04 15:00:00'),
            ('sneha@student.com', 'Brand Identity & Visual Communications Intern', 'Graphic design and typography are my strengths. Excited to work on client branding.', 'pending', None, '2026-09-08 16:00:00'),
            ('rohan@student.com', 'Computer Vision & Deep Learning Intern', 'Completed computer vision coursework in Python and OpenCV. Eager to train deep learning models on real datasets.', 'pending', None, '2026-09-09 13:00:00'),
            ('rohan@student.com', 'Quantitative Financial Analytics Intern', 'Skilled in mathematical modeling, Python analytics, and financial time series.', 'approved', None, '2026-09-10 10:00:00'),
            ('student@ims.com', 'Database Architecture & API Optimization Intern', 'I completed the database optimization internship with TechNova earlier this year.', 'completed', None, '2026-07-01 10:00:00'),
            ('priya@student.com', 'Brand Identity & Visual Communications Intern', 'Completed 2-month summer visual design internship with stellar feedback.', 'completed', None, '2026-07-02 09:00:00'),
            ('ananya@student.com', 'Data Science & Machine Learning Intern', 'Deep interest in predictive modeling and quantitative data analysis.', 'approved', None, '2026-09-11 11:30:00'),
            ('ananya@student.com', 'Business Intelligence & SQL Modeling Intern', 'Skilled in complex SQL queries, window functions, and Power BI dashboards.', 'pending', None, '2026-09-11 14:00:00'),
            ('vikram@student.com', 'Cloud Infrastructure & DevOps Automation Intern', 'Familiar with Docker containers, Linux administration, and GitHub Actions CI pipelines.', 'approved', None, '2026-09-12 09:30:00'),
            ('meera@student.com', 'UI/UX & Product Interaction Design Intern', 'Focused on accessibility standards, design systems, and mobile wireframes.', 'pending', None, '2026-09-12 16:00:00'),
            ('aditya@student.com', 'Frontend Engineer Intern (React/Vanilla JS)', 'Built several multi-page applications using modern JavaScript and React.', 'approved', None, '2026-09-13 10:00:00'),
            ('divya@student.com', 'Quantitative Financial Analytics Intern', 'Strong quantitative statistical background and probability analysis in Python.', 'pending', None, '2026-09-13 14:30:00'),
            ('kabir@student.com', 'Cybersecurity & Vulnerability Assessment Intern', 'Certified in security fundamentals with practical knowledge of packet inspection.', 'approved', None, '2026-09-14 11:00:00'),
            ('tanya@student.com', 'Growth Marketing & Product Analytics Intern', 'Experienced in digital analytics, search engine optimization, and campaign tracking.', 'pending', None, '2026-09-14 15:45:00'),
            ('tanya@student.com', 'Digital Product Strategy & Operations Intern', 'Passionate about product management and translating business needs into features.', 'approved', None, '2026-09-15 09:15:00'),
            ('rahul@student.com', 'Database Architecture & API Optimization Intern', 'Solid understanding of database normalization and query performance tuning.', 'completed', None, '2026-06-01 10:00:00'),
            ('sneha@student.com', 'Frontend Engineer Intern (React/Vanilla JS)', 'Completed full-stack interface development internship with distinction.', 'completed', None, '2026-06-15 09:00:00'),
            ('vikram@student.com', 'Python Backend Engineering Intern', 'Applied for cloud backend Python development.', 'pending', None, '2026-09-15 12:00:00'),
            ('meera@student.com', 'Brand Identity & Visual Communications Intern', 'Created illustrations and design assets for college technical magazine.', 'pending', None, '2026-09-15 13:00:00'),
            ('aditya@student.com', 'Cross-Platform Mobile App Developer Intern', 'Developed personal cross-platform mobile apps with Flutter.', 'pending', None, '2026-09-15 14:00:00'),
            ('divya@student.com', 'Business Intelligence & SQL Modeling Intern', 'Skilled in data cleaning, exploratory data analysis, and dashboarding.', 'pending', None, '2026-09-15 15:00:00'),
            ('kabir@student.com', 'Python Backend Engineering Intern', 'Experience in socket programming, REST architecture, and Linux server management.', 'pending', None, '2026-09-15 16:00:00'),
            ('ananya@student.com', 'Quantitative Financial Analytics Intern', 'Background in algorithmic research and statistical inference.', 'pending', None, '2026-09-15 16:30:00'),
            ('rohan@student.com', 'Data Science & Machine Learning Intern', 'Completed Coursera specialization in Deep Learning and Scikit-learn.', 'pending', None, '2026-09-15 17:00:00'),
            ('priya@student.com', 'Growth Marketing & Product Analytics Intern', 'Interested in data-driven growth marketing and user journey optimization.', 'pending', None, '2026-09-15 17:30:00'),
            ('student@ims.com', 'Cross-Platform Mobile App Developer Intern', 'Interested in expanding full-stack skills into native mobile development.', 'pending', None, '2026-09-15 18:00:00')
        ]

        app_id_map = {}
        for s_email, i_title, letter, status, rej, app_dt in application_records:
            s_id = student_id_map.get(s_email)
            i_id = internship_id_map.get(i_title)
            if not s_id or not i_id:
                continue
            existing = query_one(
                "SELECT id FROM applications WHERE student_id = %s AND internship_id = %s",
                (s_id, i_id)
            )
            key = f"{s_email}_{i_title}"
            if existing:
                app_id_map[key] = existing['id']
                stats['applications']['existing'] += 1
            else:
                a_id = execute(
                    """INSERT INTO applications (student_id, internship_id, cover_letter, status, rejection_reason, applied_at)
                       VALUES (%s, %s, %s, %s, %s, %s)""",
                    (s_id, i_id, letter, status, rej, app_dt)
                )
                app_id_map[key] = a_id
                stats['applications']['created'] += 1

        # 6. Internship Records (Placements: 4 ongoing, 4 completed)
        placement_records = [
            ('student@ims.com', 'Full-Stack Web Development Intern', '2026-10-01', '2026-12-31', 'ongoing', 'Assigned to Core Web Team, supervisor: Rajesh Kumar.'),
            ('priya@student.com', 'UI/UX & Product Interaction Design Intern', '2026-10-01', '2026-12-31', 'ongoing', 'Assigned to Product UX Studio, supervisor: Sarah Deshmukh.'),
            ('rahul@student.com', 'Python Backend Engineering Intern', '2026-10-15', '2027-01-15', 'ongoing', 'Assigned to Cloud Backend Division, supervisor: Amit Sharma.'),
            ('ananya@student.com', 'Data Science & Machine Learning Intern', '2026-10-01', '2027-01-31', 'ongoing', 'Assigned to Predictive Analytics Unit, supervisor: Dr. K. Raman.'),
            ('student@ims.com', 'Database Architecture & API Optimization Intern', '2026-06-01', '2026-08-31', 'completed', 'Outstanding contribution to database query performance optimization.'),
            ('priya@student.com', 'Brand Identity & Visual Communications Intern', '2026-07-01', '2026-08-31', 'completed', 'Exceptional creativity and timely delivery of brand identity assets.'),
            ('rahul@student.com', 'Database Architecture & API Optimization Intern', '2026-05-01', '2026-07-31', 'completed', 'Exceptional technical acumen in database schema design and normalization.'),
            ('sneha@student.com', 'Frontend Engineer Intern (React/Vanilla JS)', '2026-06-01', '2026-08-31', 'completed', 'Delivered accessible, high-performance UI components with distinction.')
        ]

        placement_id_map = {}
        for s_email, i_title, s_dt, e_dt, p_status, rmks in placement_records:
            s_id = student_id_map.get(s_email)
            i_id = internship_id_map.get(i_title)
            app_id = app_id_map.get(f"{s_email}_{i_title}")
            if not s_id or not i_id or not app_id:
                continue
            existing = query_one(
                "SELECT id FROM internship_records WHERE application_id = %s",
                (app_id,)
            )
            key = f"{s_email}_{i_title}"
            if existing:
                placement_id_map[key] = existing['id']
                stats['placements']['existing'] += 1
            else:
                p_id = execute(
                    """INSERT INTO internship_records (student_id, internship_id, application_id, start_date, end_date, status, remarks)
                       VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                    (s_id, i_id, app_id, s_dt, e_dt, p_status, rmks)
                )
                placement_id_map[key] = p_id
                stats['placements']['created'] += 1

        # 7. Certificates (4 verified completion credentials)
        cert_records = [
            ('student@ims.com', 'Database Architecture & API Optimization Intern', 'GB8-CERT-2026-001', '2026-09-01'),
            ('priya@student.com', 'Brand Identity & Visual Communications Intern', 'GB8-CERT-2026-002', '2026-09-02'),
            ('rahul@student.com', 'Database Architecture & API Optimization Intern', 'GB8-CERT-2026-003', '2026-08-15'),
            ('sneha@student.com', 'Frontend Engineer Intern (React/Vanilla JS)', 'GB8-CERT-2026-004', '2026-09-05')
        ]

        for s_email, i_title, cert_no, iss_dt in cert_records:
            s_id = student_id_map.get(s_email)
            i_id = internship_id_map.get(i_title)
            app_id = app_id_map.get(f"{s_email}_{i_title}")
            if not s_id or not i_id or not app_id:
                continue
            existing = query_one("SELECT id FROM certificates WHERE certificate_no = %s", (cert_no,))
            if existing:
                stats['certificates']['existing'] += 1
            else:
                execute(
                    """INSERT INTO certificates (student_id, internship_id, application_id, certificate_no, issue_date)
                       VALUES (%s, %s, %s, %s, %s)""",
                    (s_id, i_id, app_id, cert_no, iss_dt)
                )
                stats['certificates']['created'] += 1

        # 8. Notifications
        notif_records = [
            ('student@ims.com', '🎉 Congratulations! Your application for "Full-Stack Web Development Intern" at TechNova Solutions has been approved.', '/student/my-internship'),
            ('student@ims.com', '📜 Your completion certificate for "Database Architecture Intern" is ready for download.', '/student/certificate/1'),
            ('priya@student.com', '🎉 Congratulations! Your application for "UI/UX & Product Design Intern" at GreenLeaf Studios has been approved.', '/student/my-internship'),
            ('rahul@student.com', '🎉 Congratulations! Your application for "Python Backend Engineering Intern" at CloudForge Systems has been approved.', '/student/my-internship'),
            ('company@ims.com', '📥 New candidate application received for "Full-Stack Web Development Intern" from Arjun Sharma.', '/company/applications'),
            ('company2@ims.com', '📥 New candidate application received for "Data Science & Machine Learning Intern" from Ananya Gupta.', '/company/applications'),
            ('company3@ims.com', '📥 New candidate application received for "UI/UX & Product Interaction Design Intern" from Priya Patel.', '/company/applications'),
            ('admin@ims.com', 'System audit: 32 total internship applications registered across 8 partner organizations.', '/admin/dashboard')
        ]

        for email, msg, link in notif_records:
            u_id = user_id_map.get(email)
            if not u_id:
                continue
            existing = query_one(
                "SELECT id FROM notifications WHERE user_id = %s AND message = %s",
                (u_id, msg)
            )
            if existing:
                stats['notifications']['existing'] += 1
            else:
                execute(
                    "INSERT INTO notifications (user_id, message, link, is_read) VALUES (%s, %s, %s, 0)",
                    (u_id, msg, link)
                )
                stats['notifications']['created'] += 1

    finally:
        conn.close()

    print("\n--------------------------------------------------")
    print("  SEEDING OPERATION SUMMARY")
    print("--------------------------------------------------")
    for entity, counts in stats.items():
        print(f"  {entity.capitalize():<15}: {counts['created']} created, {counts['existing']} already present")
    print("--------------------------------------------------")
    print("  All demo accounts are verified ready.")
    print("  Demo Logins:")
    print("    - Admin:   admin@ims.com   / Admin@123")
    print("    - Student: student@ims.com / Student@123")
    print("    - Company: company@ims.com / Company@123")
    print("==================================================\n")
    return stats

if __name__ == '__main__':
    seed_demo_data()

"""
Database Seed Script for GB8 Internship Management System (IMS).
Populates the database with realistic demo data, standard roles, and secure password hashes.
Demo credentials:
- Admin:   admin@ims.com   / Admin@123
- Student: student@ims.com / Student@123
- Company: company@ims.com / Company@123
"""

import os
import sys
import sqlite3

# Ensure root directory is on Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

import pymysql
from werkzeug.security import generate_password_hash
from config import Config

def seed_sqlite(db_path=None, force=False):
    if not db_path:
        db_path = getattr(Config, 'SQLITE_PATH', os.path.join(Config.DATA_DIR, 'gb8.db'))
    
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    # Safety check: if database already has users and force is False, do not destroy data
    if not force and os.path.exists(db_path) and os.path.getsize(db_path) > 0:
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users';")
        if cursor.fetchone():
            cursor.execute("SELECT COUNT(*) FROM users;")
            user_count = cursor.fetchone()[0]
            if user_count > 0:
                print(f"[SEED] Database at {db_path} already contains {user_count} users. Skipping destructive seed to preserve data.")
                conn.close()
                return

    print(f"Connecting to SQLite database at {db_path} for initial seed...")
    cursor.execute("PRAGMA foreign_keys = OFF;")

    # Drop existing tables
    tables = ['system_settings', 'file_records', 'contact_messages', 'notifications', 'certificates', 'internship_records', 'applications', 'internships', 'companies', 'students', 'users']
    for t in tables:
        cursor.execute(f"DROP TABLE IF EXISTS {t};")

    cursor.executescript("""
    CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        roll_no TEXT,
        mobile TEXT,
        college TEXT,
        course TEXT,
        year TEXT,
        skills TEXT,
        address TEXT,
        profile_photo TEXT,
        resume TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE companies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        company_name TEXT NOT NULL,
        phone TEXT,
        website TEXT,
        industry TEXT,
        address TEXT,
        description TEXT,
        logo TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE internships (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        skills TEXT,
        duration TEXT,
        location TEXT,
        start_date DATE,
        end_date DATE,
        application_deadline DATE,
        stipend TEXT DEFAULT 'Unpaid',
        openings INTEGER DEFAULT 1,
        category TEXT NOT NULL DEFAULT 'Software Development',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
    );

    CREATE TABLE applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        internship_id INTEGER NOT NULL,
        cover_letter TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        rejection_reason TEXT,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (student_id, internship_id),
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE
    );

    CREATE TABLE internship_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        internship_id INTEGER NOT NULL,
        application_id INTEGER NOT NULL,
        start_date DATE,
        end_date DATE,
        status TEXT NOT NULL DEFAULT 'ongoing',
        remarks TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
        FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
    );

    CREATE TABLE certificates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        internship_id INTEGER NOT NULL,
        application_id INTEGER NOT NULL,
        certificate_no TEXT UNIQUE,
        issue_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
        FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
    );

    CREATE TABLE notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        message TEXT NOT NULL,
        link TEXT,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    """)
    cursor.execute("PRAGMA foreign_keys = ON;")
    
    # Populate the initial demo records
    populate_demo_data(cursor, is_sqlite=True)
    conn.commit()

    # Apply any structural migrations
    try:
        from backend.database.migrations import apply_sqlite_migrations
        apply_sqlite_migrations(conn)
    except Exception as me:
        print(f"[SEED] Migrations note: {me}")

    print(f"[SEED] Initial SQLite database populated successfully at {db_path}.")
    conn.close()
    return True

def populate_demo_data(cursor, is_sqlite=True):
    """Insert the baseline demonstration records for students, companies, listings, and applications."""
    def exec_many(sql, data):
        if is_sqlite:
            sql = sql.replace('%s', '?')
        cursor.executemany(sql, data)

# Passwords
    admin_pw = generate_password_hash("Admin@123")
    student_pw = generate_password_hash("Student@123")
    company_pw = generate_password_hash("Company@123")

    # 1. Users (Admin + 12 Students + 8 Companies = 21 Users)
    users = [
        (1, 'IMS Administrator', 'admin@ims.com', admin_pw, 'admin', 1),
        # Students (IDs 2 to 13)
        (2, 'Arjun Sharma', 'student@ims.com', student_pw, 'student', 1),
        (3, 'Priya Patel', 'priya@student.com', student_pw, 'student', 1),
        (4, 'Rahul Verma', 'rahul@student.com', student_pw, 'student', 1),
        (5, 'Sneha Joshi', 'sneha@student.com', student_pw, 'student', 1),
        (6, 'Rohan Mehta', 'rohan@student.com', student_pw, 'student', 1),
        (7, 'Ananya Gupta', 'ananya@student.com', student_pw, 'student', 1),
        (8, 'Vikram Singh', 'vikram@student.com', student_pw, 'student', 1),
        (9, 'Meera Nambiar', 'meera@student.com', student_pw, 'student', 1),
        (10, 'Aditya Roy', 'aditya@student.com', student_pw, 'student', 1),
        (11, 'Divya Menon', 'divya@student.com', student_pw, 'student', 1),
        (12, 'Kabir Das', 'kabir@student.com', student_pw, 'student', 1),
        (13, 'Tanya Kapoor', 'tanya@student.com', student_pw, 'student', 1),
        # Companies (IDs 14 to 21)
        (14, 'TechNova Solutions', 'company@ims.com', company_pw, 'company', 1),
        (15, 'DataSphere Analytics', 'company2@ims.com', company_pw, 'company', 1),
        (16, 'GreenLeaf Studios', 'company3@ims.com', company_pw, 'company', 1),
        (17, 'CloudForge Systems', 'cloudforge@ims.com', company_pw, 'company', 1),
        (18, 'Apex Quant Labs', 'apex@ims.com', company_pw, 'company', 1),
        (19, 'CypherSec Technologies', 'cyphersec@ims.com', company_pw, 'company', 1),
        (20, 'Pulse Dynamics', 'pulse@ims.com', company_pw, 'company', 1),
        (21, 'BrightPath Digital', 'brightpath@ims.com', company_pw, 'company', 1)
    ]
    exec_many(
        "INSERT INTO users (id, name, email, password, role, is_active) VALUES (%s, %s, %s, %s, %s, %s);",
        users
    )

    # 2. Students (12 records)
    students = [
        (1, 2, 'BCA2024001', '9876543210', 'Government College of Science & Tech', 'BCA', '3rd Year',
         'HTML5, CSS3, JavaScript, Python, MySQL, Git', 'Sector 12, Chandigarh', None, None),
        (2, 3, 'BCA2024002', '8765432109', 'Pune Institute of Technology', 'BCA', '2nd Year',
         'Figma, UI Design, Wireframing, CSS3, Prototyping', 'Kothrud, Pune', None, None),
        (3, 4, 'BCA2024003', '7654321098', 'Delhi Technological Institute', 'BCA', '3rd Year',
         'Python, Flask, PostgreSQL, Docker, Redis', 'Dwarka, New Delhi', None, None),
        (4, 5, 'BCA2024004', '6543210987', 'Mumbai University of Engineering', 'MCA', '1st Year',
         'Node.js, Express, MongoDB, Vue.js, Docker', 'Andheri, Mumbai', None, None),
        (5, 6, 'BCA2024005', '5432109876', 'Ahmedabad College of Computer Applications', 'BSc CS', '3rd Year',
         'C++, Python, Machine Learning, TensorFlow, SQL', 'Satellite, Ahmedabad', None, None),
        (6, 7, 'BTECH202401', '9811223344', 'Hyderabad Institute of Tech & Science', 'B.Tech CS', '3rd Year',
         'Python, Pandas, Scikit-learn, SQL, Power BI', 'Madhapur, Hyderabad', None, None),
        (7, 8, 'BTECH202402', '9822334455', 'Chandigarh University of Engineering', 'B.Tech IT', '4th Year',
         'Linux, Docker, Kubernetes, AWS, Bash, Git', 'Mohali, Punjab', None, None),
        (8, 9, 'BDES202401', '9833445566', 'National Design Institute', 'B.Des', '3rd Year',
         'Figma, Illustrator, Adobe XD, Design Systems, Typography', 'Bandra, Mumbai', None, None),
        (9, 10, 'MCA202401', '9844556677', 'Kolkata Engineering College', 'MCA', '2nd Year',
         'React, TypeScript, Next.js, Tailwind, REST APIs', 'Salt Lake, Kolkata', None, None),
        (10, 11, 'BSC202401', '9855667788', 'Chennai Mathematical Institute', 'BSc Statistics', '3rd Year',
         'R, Python, Probability, Quantitative Models, SQL', 'Adyar, Chennai', None, None),
        (11, 12, 'BTECH202403', '9866778899', 'IIT Kanpur Technical Extension', 'B.Tech CS', '3rd Year',
         'C, Network Security, Wireshark, Cryptography, Python', 'Kalyanpur, Kanpur', None, None),
        (12, 13, 'BBA202401', '9877889900', 'Symbiosis Center for Management', 'BBA Analytics', '3rd Year',
         'Market Research, Excel, SEO, Google Analytics, Power BI', 'Viman Nagar, Pune', None, None)
    ]
    exec_many(
        """INSERT INTO students 
           (id, user_id, roll_no, mobile, college, course, year, skills, address, profile_photo, resume) 
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);""",
        students
    )

    # 3. Companies (8 records)
    companies = [
        (1, 14, 'TechNova Solutions', '040-40123456', 'https://technova.example.com', 'Information Technology',
         'HITEC City, Hyderabad, Telangana',
         'TechNova is a premier software engineering firm delivering scalable cloud architectures, enterprise web applications, and digital platforms.',
         None),
        (2, 15, 'DataSphere Analytics', '0124-5012678', 'https://datasphere.example.com', 'Data & AI Services',
         'Cyber City, Gurugram, Haryana',
         'DataSphere is an industry-leading data intelligence and machine learning analytics provider empowering global enterprise decision-making.',
         None),
        (3, 16, 'GreenLeaf Studios', '022-67890123', 'https://greenleaf.example.com', 'Digital Design & UX',
         'Bandra Kurla Complex, Mumbai, Maharashtra',
         'GreenLeaf Studios is an award-winning digital experience studio creating world-class UI/UX design systems and consumer applications.',
         None),
        (4, 17, 'CloudForge Systems', '080-33445566', 'https://cloudforge.example.com', 'Cloud & DevOps',
         'Indiranagar, Bengaluru, Karnataka',
         'CloudForge delivers resilient microservices, Kubernetes infrastructure automation, and high-performance backend pipelines.',
         None),
        (5, 18, 'Apex Quant Labs', '022-88990011', 'https://apexquant.example.com', 'FinTech & Quant',
         'Nariman Point, Mumbai, Maharashtra',
         'Apex Quant Labs engineers algorithmic trading platforms, financial models, and high-frequency risk analytics systems.',
         None),
        (6, 19, 'CypherSec Technologies', '020-22334455', 'https://cyphersec.example.com', 'Cybersecurity',
         'Koregaon Park, Pune, Maharashtra',
         'CypherSec provides enterprise vulnerability assessments, penetration testing, and automated security orchestration.',
         None),
        (7, 20, 'Pulse Dynamics', '044-66778899', 'https://pulsedynamics.example.com', 'Mobile & HealthTech',
         'T. Nagar, Chennai, Tamil Nadu',
         'Pulse Dynamics crafts intuitive cross-platform mobile apps and connected digital health monitoring solutions.',
         None),
        (8, 21, 'BrightPath Digital', '0120-9988776', 'https://brightpath.example.com', 'Growth & Marketing',
         'Sector 62, Noida, Uttar Pradesh',
         'BrightPath is a growth marketing consultancy specializing in product analytics, conversion optimization, and brand narrative.',
         None)
    ]
    exec_many(
        """INSERT INTO companies 
           (id, user_id, company_name, phone, website, industry, address, description, logo) 
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s);""",
        companies
    )

    # 4. Internships (16 listings across categories)
    internships = [
        (1, 1, 'Full-Stack Web Development Intern',
         'Collaborate with our web engineering team to build responsive, accessible web portals. You will develop backend REST APIs in Python/Flask, integrate modern frontend components, and participate in code reviews.',
         'HTML5, CSS3, JavaScript, Python, REST APIs, Git', '3 Months', 'Hyderabad (Hybrid)',
         '2026-10-01', '2026-12-31', '2026-09-30', '₹12,000/month', 3, 'Software Development', 'active'),

        (2, 4, 'Python Backend Engineering Intern',
         'Join our core backend infrastructure division to architect robust microservices, optimize MySQL database indexes, and implement secure token-based authentication workflows.',
         'Python, Flask, MySQL, Database Indexing, Git', '3 Months', 'Bengaluru (Remote)',
         '2026-10-15', '2027-01-15', '2026-10-05', '₹15,000/month', 2, 'Software Development', 'active'),

        (3, 2, 'Data Science & Machine Learning Intern',
         'Assist our analytics team in preprocessing big datasets, developing classification and regression models in Python, and generating actionable visualizations for leadership.',
         'Python, Pandas, NumPy, Scikit-learn, SQL', '4 Months', 'Gurugram (Hybrid)',
         '2026-10-01', '2027-01-31', '2026-09-28', '₹16,000/month', 2, 'Data & AI', 'active'),

        (4, 3, 'UI/UX & Product Interaction Design Intern',
         'Create user flows, interactive prototypes in Figma, and design systems for enterprise SaaS applications. Work closely with product managers and engineers on usability.',
         'Figma, User Research, Prototyping, Design Systems', '3 Months', 'Mumbai (On-site)',
         '2026-10-01', '2026-12-31', '2026-09-30', '₹10,000/month', 2, 'Design', 'active'),

        (5, 5, 'Quantitative Financial Analytics Intern',
         'Build mathematical models, analyze financial time-series data using Python, and develop algorithmic backtesting modules for financial markets.',
         'Python, Statistics, Time-Series Analysis, SQL', '3 Months', 'Mumbai (Hybrid)',
         '2026-10-10', '2027-01-10', '2026-10-01', '₹18,000/month', 2, 'Data & AI', 'active'),

        (6, 7, 'Cross-Platform Mobile App Developer Intern',
         'Develop and maintain fluid mobile applications for iOS and Android using Flutter or React Native. Integrate secure client-side storage and background sync APIs.',
         'Flutter, React Native, Mobile UX, REST APIs', '2 Months', 'Chennai (Remote)',
         '2026-11-01', '2026-12-31', '2026-10-20', '₹10,000/month', 2, 'Software Development', 'active'),

        (7, 6, 'Cybersecurity & Vulnerability Assessment Intern',
         'Conduct vulnerability scans, inspect network traffic logs, and assist senior analysts in penetration testing web applications to identify security flaws.',
         'Network Security, Linux, Wireshark, OWASP Top 10, Python', '3 Months', 'Pune (Hybrid)',
         '2026-10-15', '2027-01-15', '2026-10-05', '₹14,000/month', 2, 'Software Development', 'active'),

        (8, 8, 'Growth Marketing & Product Analytics Intern',
         'Analyze customer acquisition funnels, draft search engine optimization strategies, and build interactive conversion dashboards using Google Analytics and Power BI.',
         'Google Analytics, Power BI, SEO, Content Strategy', '2 Months', 'Noida (Remote)',
         '2026-10-15', '2026-12-15', '2026-10-08', '₹9,000/month', 2, 'Business & Marketing', 'active'),

        (9, 4, 'Cloud Infrastructure & DevOps Automation Intern',
         'Automate application deployment pipelines using Docker, GitHub Actions, and Linux shell scripts. Monitor system uptime and manage cloud server configurations.',
         'Docker, Linux, CI/CD, Bash, Cloud Fundamentals', '3 Months', 'Bengaluru (On-site)',
         '2026-11-01', '2027-01-31', '2026-10-25', '₹14,000/month', 1, 'Software Development', 'active'),

        (10, 2, 'Computer Vision & Deep Learning Intern',
         'Train convolutional neural networks for object detection and image classification tasks. Experiment with PyTorch and optimize model inference on embedded devices.',
         'Python, PyTorch, OpenCV, Deep Learning, Linear Algebra', '4 Months', 'Gurugram (On-site)',
         '2026-10-01', '2027-01-31', '2026-09-25', '₹18,000/month', 1, 'Data & AI', 'active'),

        (11, 3, 'Brand Identity & Visual Communications Intern',
         'Produce brand guidelines, illustrative icon sets, and presentation decks for premier digital clients. Collaborate on digital brand storytelling.',
         'Illustrator, Photoshop, Typography, Brand Identity', '2 Months', 'Mumbai (On-site)',
         '2026-10-15', '2026-12-15', '2026-10-10', '₹8,000/month', 1, 'Design', 'active'),

        (12, 5, 'Business Intelligence & SQL Modeling Intern',
         'Design dimensional database models, draft complex SQL aggregation queries, and develop automated executive reporting dashboards.',
         'SQL, Data Warehousing, Power BI, Excel Modeling', '3 Months', 'Mumbai (Remote)',
         '2026-11-01', '2027-01-31', '2026-10-20', '₹12,000/month', 2, 'Business & Marketing', 'active'),

        (13, 1, 'Frontend Engineer Intern (React/Vanilla JS)',
         'Translate UI wireframes into responsive, high-performance web interfaces. Optimize DOM rendering performance and implement accessible semantic components.',
         'JavaScript, HTML5, CSS3, React, Web Accessibility', '3 Months', 'Hyderabad (On-site)',
         '2026-10-15', '2027-01-15', '2026-10-05', '₹11,000/month', 2, 'Software Development', 'active'),

        (14, 2, 'Natural Language Processing (NLP) Intern',
         'Work with text tokenization, sentiment analysis, and transformer-based language models to extract key insights from unstructured corporate documents.',
         'Python, HuggingFace, Transformers, NLTK, SQL', '3 Months', 'Gurgaon (Remote)',
         '2026-11-01', '2027-01-31', '2026-10-22', '₹16,000/month', 1, 'Data & AI', 'active'),

        (15, 8, 'Digital Product Strategy & Operations Intern',
         'Conduct competitive intelligence benchmarking, gather student user feedback, and synthesize feature requirement documents for web products.',
         'Product Strategy, Agile, User Interviews, Documentation', '2 Months', 'Noida (Hybrid)',
         '2026-11-01', '2026-12-31', '2026-10-25', '₹10,000/month', 1, 'Business & Marketing', 'active'),

        (16, 1, 'Database Architecture & API Optimization Intern',
         'Audit slow MySQL query execution plans, design normalization schemes, and build high-throughput REST API endpoints in Python.',
         'MySQL, Query Profiling, Python, Index Optimization', '3 Months', 'Hyderabad (Remote)',
         '2026-10-20', '2027-01-20', '2026-10-10', '₹13,000/month', 2, 'Software Development', 'active')
    ]
    exec_many(
        """INSERT INTO internships 
           (id, company_id, title, description, skills, duration, location, start_date, end_date, application_deadline, stipend, openings, category, status)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);""",
        internships
    )

    # 5. Applications (32 records)
    applications = [
        (1, 1, 1, 'I am a 3rd year BCA student with practical knowledge of HTML, CSS, JavaScript, and Python. I have built full-stack projects and look forward to contributing at TechNova.', 'approved', None, '2026-09-01 10:00:00'),
        (2, 1, 3, 'Passionate about machine learning and data modeling with Python and Pandas. Excited to learn from DataSphere data engineers.', 'pending', None, '2026-09-05 11:00:00'),
        (3, 2, 1, 'Applied with portfolio of modern responsive layouts.', 'rejected', 'Candidate lacks required experience in production backend APIs.', '2026-09-02 09:00:00'),
        (4, 2, 4, 'Passionate about user experience design. I regularly design interactive prototypes in Figma for college initiatives.', 'approved', None, '2026-09-04 15:00:00'),
        (5, 3, 2, 'Backend development enthusiast with experience designing REST endpoints in Python and MySQL.', 'approved', None, '2026-09-03 10:00:00'),
        (6, 3, 7, 'Strong foundation in networking, Linux command-line, and ethical hacking fundamentals.', 'pending', None, '2026-09-07 12:00:00'),
        (7, 4, 4, 'Specialized in UI/UX research and design systems.', 'approved', None, '2026-09-04 15:00:00'),
        (8, 4, 11, 'Graphic design and typography are my strengths. Excited to work on client branding.', 'pending', None, '2026-09-08 16:00:00'),
        (9, 5, 10, 'Completed computer vision coursework in Python and OpenCV. Eager to train deep learning models on real datasets.', 'pending', None, '2026-09-09 13:00:00'),
        (10, 5, 5, 'Skilled in mathematical modeling, Python analytics, and financial time series.', 'approved', None, '2026-09-10 10:00:00'),
        (11, 1, 16, 'I completed the database optimization internship with TechNova earlier this year.', 'completed', None, '2026-07-01 10:00:00'),
        (12, 2, 11, 'Completed 2-month summer visual design internship with stellar feedback.', 'completed', None, '2026-07-02 09:00:00'),
        (13, 6, 3, 'Deep interest in predictive modeling and quantitative data analysis.', 'approved', None, '2026-09-11 11:30:00'),
        (14, 6, 12, 'Skilled in complex SQL queries, window functions, and Power BI dashboards.', 'pending', None, '2026-09-11 14:00:00'),
        (15, 7, 9, 'Familiar with Docker containers, Linux administration, and GitHub Actions CI pipelines.', 'approved', None, '2026-09-12 09:30:00'),
        (16, 8, 4, 'Focused on accessibility standards, design systems, and mobile wireframes.', 'pending', None, '2026-09-12 16:00:00'),
        (17, 9, 13, 'Built several multi-page applications using modern JavaScript and React.', 'approved', None, '2026-09-13 10:00:00'),
        (18, 10, 5, 'Strong quantitative statistical background and probability analysis in Python.', 'pending', None, '2026-09-13 14:30:00'),
        (19, 11, 7, 'Certified in security fundamentals with practical knowledge of packet inspection.', 'approved', None, '2026-09-14 11:00:00'),
        (20, 12, 8, 'Experienced in digital analytics, search engine optimization, and campaign tracking.', 'pending', None, '2026-09-14 15:45:00'),
        (21, 12, 15, 'Passionate about product management and translating business needs into features.', 'approved', None, '2026-09-15 09:15:00'),
        (22, 3, 16, 'Solid understanding of database normalization and query performance tuning.', 'completed', None, '2026-06-01 10:00:00'),
        (23, 4, 13, 'Completed full-stack interface development internship with distinction.', 'completed', None, '2026-06-15 09:00:00'),
        (24, 7, 2, 'Applied for cloud backend Python development.', 'pending', None, '2026-09-15 12:00:00'),
        (25, 8, 11, 'Created illustrations and design assets for college technical magazine.', 'pending', None, '2026-09-15 13:00:00'),
        (26, 9, 6, 'Developed personal cross-platform mobile apps with Flutter.', 'pending', None, '2026-09-15 14:00:00'),
        (27, 10, 12, 'Skilled in data cleaning, exploratory data analysis, and dashboarding.', 'pending', None, '2026-09-15 15:00:00'),
        (28, 11, 2, 'Experience in socket programming, REST architecture, and Linux server management.', 'pending', None, '2026-09-15 16:00:00'),
        (29, 6, 5, 'Background in algorithmic research and statistical inference.', 'pending', None, '2026-09-15 16:30:00'),
        (30, 5, 3, 'Completed Coursera specialization in Deep Learning and Scikit-learn.', 'pending', None, '2026-09-15 17:00:00'),
        (31, 2, 8, 'Interested in data-driven growth marketing and user journey optimization.', 'pending', None, '2026-09-15 17:30:00'),
        (32, 1, 6, 'Interested in expanding full-stack skills into native mobile development.', 'pending', None, '2026-09-15 18:00:00')
    ]
    exec_many(
        """INSERT INTO applications 
           (id, student_id, internship_id, cover_letter, status, rejection_reason, applied_at)
           VALUES (%s, %s, %s, %s, %s, %s, %s);""",
        applications
    )

    # 6. Internship Records (8 placements: 4 ongoing, 4 completed)
    records = [
        (1, 1, 1, 1, '2026-10-01', '2026-12-31', 'ongoing', 'Assigned to Core Web Team, supervisor: Rajesh Kumar.'),
        (2, 2, 4, 4, '2026-10-01', '2026-12-31', 'ongoing', 'Assigned to Product UX Studio, supervisor: Sarah Deshmukh.'),
        (3, 3, 2, 5, '2026-10-15', '2027-01-15', 'ongoing', 'Assigned to Cloud Backend Division, supervisor: Amit Sharma.'),
        (4, 6, 3, 13, '2026-10-01', '2027-01-31', 'ongoing', 'Assigned to Predictive Analytics Unit, supervisor: Dr. K. Raman.'),
        (5, 1, 16, 11, '2026-06-01', '2026-08-31', 'completed', 'Outstanding contribution to MySQL query performance optimization.'),
        (6, 2, 11, 12, '2026-07-01', '2026-08-31', 'completed', 'Exceptional creativity and timely delivery of brand identity assets.'),
        (7, 3, 16, 22, '2026-05-01', '2026-07-31', 'completed', 'Exceptional technical acumen in database schema design and normalization.'),
        (8, 4, 13, 23, '2026-06-01', '2026-08-31', 'completed', 'Delivered accessible, high-performance UI components with distinction.')
    ]
    exec_many(
        """INSERT INTO internship_records 
           (id, student_id, internship_id, application_id, start_date, end_date, status, remarks)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s);""",
        records
    )

    # 7. Certificates (4 completed internships with formal verification IDs)
    certificates = [
        (1, 1, 16, 11, 'GB8-CERT-2026-001', '2026-09-01'),
        (2, 2, 11, 12, 'GB8-CERT-2026-002', '2026-09-02'),
        (3, 3, 16, 22, 'GB8-CERT-2026-003', '2026-08-15'),
        (4, 4, 13, 23, 'GB8-CERT-2026-004', '2026-09-05')
    ]
    exec_many(
        """INSERT INTO certificates 
           (id, student_id, internship_id, application_id, certificate_no, issue_date)
           VALUES (%s, %s, %s, %s, %s, %s);""",
        certificates
    )

    # 8. Notifications
    notifications = [
        (2, '🎉 Congratulations! Your application for "Full-Stack Web Development Intern" at TechNova Solutions has been approved.', '/student/my-internship', 0),
        (2, '📜 Your completion certificate for "Database Architecture Intern" is ready for download.', '/student/certificate/1', 0),
        (3, '🎉 Congratulations! Your application for "UI/UX & Product Design Intern" at GreenLeaf Studios has been approved.', '/student/my-internship', 0),
        (4, '🎉 Congratulations! Your application for "Python Backend Engineering Intern" at CloudForge Systems has been approved.', '/student/my-internship', 0),
        (14, '📥 New candidate application received for "Full-Stack Web Development Intern" from Arjun Sharma.', '/company/applications', 0),
        (15, '📥 New candidate application received for "Data Science & Machine Learning Intern" from Ananya Gupta.', '/company/applications', 0),
        (16, '📥 New candidate application received for "UI/UX & Product Interaction Design Intern" from Priya Patel.', '/company/applications', 0),
        (1, 'System audit: 32 total internship applications registered across 8 partner organizations.', '/admin/dashboard', 0)
    ]
    exec_many(
        """INSERT INTO notifications (user_id, message, link, is_read) VALUES (%s, %s, %s, %s);""",
        notifications
    )
    print("[SEED] Baseline demo records prepared: 21 users, 12 students, 8 companies, 16 internships, 32 applications.")

def run_seed(db_path=None, force=False):
    """Seed target database, choosing MySQL if configured and available, otherwise SQLite."""
    use_mysql = os.environ.get('USE_MYSQL', '0').lower() in ('1', 'true', 'yes')
    if use_mysql:
        try:
            import pymysql
            conn = pymysql.connect(
                host=Config.MYSQL_HOST,
                user=Config.MYSQL_USER,
                password=Config.MYSQL_PASSWORD,
                port=Config.MYSQL_PORT,
                charset='utf8mb4',
                autocommit=False,
                connect_timeout=2
            )
            cursor = conn.cursor()
            cursor.execute("CREATE DATABASE IF NOT EXISTS internship_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
            cursor.execute("USE internship_management;")
            schema_path = os.path.join(os.path.dirname(__file__), 'schema.sql')
            with open(schema_path, 'r', encoding='utf-8') as f:
                for stmt in f.read().split(';'):
                    if stmt.strip():
                        cursor.execute(stmt)
            populate_demo_data(cursor, is_sqlite=False)
            conn.commit()
            cursor.close()
            conn.close()
            print("MySQL database seeded successfully.")
            return
        except Exception as e:
            raise RuntimeError(
                f"MySQL seeding failed ({Config.MYSQL_HOST}:{Config.MYSQL_PORT}/{Config.MYSQL_DB}). "
                f"Ensure MySQL/XAMPP is running and credentials in .env are valid. Error: {e}"
            ) from e

    seed_sqlite(db_path, force=force)

if __name__ == '__main__':
    run_seed()

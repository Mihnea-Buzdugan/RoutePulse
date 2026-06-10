Link către prezentare: https://youtu.be/sFR1MrPeVD8?si=L7CDu9XkQJsMAxalhttps://youtu.be/sFR1MrPeVD8?si=L7CDu9XkQJsMAxal

Instrucțiuni pas cu pas:

1.E nevoie de python și Node.js instalat:

2.în linia de comandă rulăm la baza proiectului (C:\RoutePulse\) următoarele comenzi:

    python -m venv venv (doar prima dată când instalăm proiectul)
    venv\Scripts\activate

3. Intrăm în folderul backend cu instrucțiunea - cd backend și folosim următoarele comenzi:

    pip install -r requirements.txt (doar prima dată când instalăm proiectul)
    python manage.py runserver (pentru a deschide aplicația Django)

4. Deschidem o altă linie de comandă și în folderul frontend folosim următoarele comenzi:

    npm install (doar prima dată când instalăm proiectul)
    npm start (pentru a deschide proiectul React)


Aplicația va fi disponibilă la:
- Django Admin Page: http://localhost:8000/
- Frontend: http://localhost:3000/
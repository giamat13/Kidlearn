// כל טאב חדש נפתח בכתובת הזו. אם משנים אותה, משנים גם את KidlearnUrl ב-desktop/app/Program.cs
const KIDLEARN_URL = "https://kidlearn.giamat13.com/";

// replace (ולא assign) כדי שכפתור "חזור" לא יחזיר לדף הביניים
location.replace(KIDLEARN_URL);

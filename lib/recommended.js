// Discursos recomendados, agrupados por tema. Solo apóstoles y Primera Presidencia.
import { CALLINGS, callingCodeFor } from "./leaders.js";

const PHOTO = (id) => `https://www.churchofjesuschrist.org/imgs/${id}/full/!400,/0/default`;
const MONTH = { "04": "Abril", "10": "Octubre" };

function talk(path, speaker, title, titleEnglish, asset, duration) {
  const [year, month, slug] = path.split("/");
  return {
    id: path,
    slug,
    year,
    month,
    conferenceLabel: `${MONTH[month]} ${year}`,
    speaker,
    title,
    titleEnglish,
    photo: PHOTO(asset),
    duration,
    url: `https://www.churchofjesuschrist.org/study/general-conference/${path}?lang=eng`,
    calling: CALLINGS[callingCodeFor(speaker, year, month)] || "",
  };
}

export const TOPICS = [
  {
    name: "Jesucristo",
    talks: [
      talk("2009/04/none-were-with-him", "Jeffrey R. Holland", "Nadie estuvo con Él", "None Were with Him", "327e93f790748f650571aa5dc0b1355585ea5ee4", 1099),
      talk("1985/04/the-purifying-power-of-gethsemane", "Bruce R. McConkie", "El poder purificador de Getsemaní", "The Purifying Power of Gethsemane", "bc0e3d17806c4034a18add5a11c3efb1fde4206f", 949),
      talk("2017/04/drawing-the-power-of-jesus-christ-into-our-lives", "Russell M. Nelson", "Cómo obtener el poder de Jesucristo en nuestra vida", "Drawing the Power of Jesus Christ into Our Lives", "f63e06400f280c428df9f5dba133b57034721e8b", 891),
      talk("2015/04/the-gift-of-grace", "Dieter F. Uchtdorf", "El don de la gracia", "The Gift of Grace", "3df3720320c0c11e652b5a70c522c9bd8bfb4cf2", 1153),
      talk("1996/10/the-atonement", "Russell M. Nelson", "La Expiación", "The Atonement", "78365585165145836f60ac01bf517995bf5f37a7", 960),
    ],
  },
  {
    name: "Fe y esperanza",
    talks: [
      talk("2013/04/lord-i-believe", "Jeffrey R. Holland", "“Creo”", "“Lord, I Believe”", "6b0ae1a363362b138509cb6469d3d372d23b64ff", 883),
      talk("2008/10/the-infinite-power-of-hope", "Dieter F. Uchtdorf", "El poder infinito de la esperanza", "The Infinite Power of Hope", "fa13c95afa54806a8a77f0fa6cd8ce1a4517c9c5", 123),
      talk("1999/10/an-high-priest-of-good-things-to-come", "Jeffrey R. Holland", "“Sumo sacerdote de los bienes venideros”", "“An High Priest of Good Things to Come”", "9b81b40046b68eb3ae85303e83a6c1939ab25b99", 1165),
      talk("2012/04/mountains-to-climb", "Henry B. Eyring", "Montañas que ascender", "Mountains to Climb", "97ddcd8b5f395858b275af356f9cdbf812537c14", 1178),
    ],
  },
  {
    name: "Consuelo",
    talks: [
      talk("2013/10/like-a-broken-vessel", "Jeffrey R. Holland", "Como una vasija quebrada", "Like a Broken Vessel", "e2018eb9370809e27283ea86d7f7ef3b53111483", 851),
      talk("2006/10/sunday-will-come", "Joseph B. Wirthlin", "El domingo llegará", "Sunday Will Come", "7e33d906e873c3fbd4b75ab8bd277a872457fb1b", 816),
      talk("2014/04/bear-up-their-burdens-with-ease", "David A. Bednar", "Soportar sus cargas con facilidad", "Bear Up Their Burdens with Ease", "9c8db8c3936f0adb315f8c63b60454fba9e15140", 983),
      talk("2009/10/safety-for-the-soul", "Jeffrey R. Holland", "Seguridad para el alma", "Safety for the Soul", "2a7d9cc81a4a3c2401ae3e567cd3f24964543925", 1004),
    ],
  },
  {
    name: "Gozo",
    talks: [
      talk("2016/10/joy-and-spiritual-survival", "Russell M. Nelson", "El gozo y la supervivencia espiritual", "Joy and Spiritual Survival", "d5a0ec4375f63270222ac2b215cc0d8d2be8bb89", 1021),
      talk("2008/10/come-what-may-and-love-it", "Joseph B. Wirthlin", "Venga lo que venga, disfrútalo", "Come What May, and Love It", "e41f53bb5eafced9171483141ba971dceae27e8c", 809),
      talk("2008/10/finding-joy-in-the-journey", "Thomas S. Monson", "Encontrar gozo en el trayecto", "Finding Joy in the Journey", "35c53c03b7cfe55b67c0bb0f16811582400da85a", 1308),
      talk("2011/10/forget-me-not", "Dieter F. Uchtdorf", "No me olvides", "Forget Me Not", "8a6134b8938756fdaa61656e5c552a59c555ea3e", 1302),
    ],
  },
  {
    name: "Perdón",
    talks: [
      talk("2012/04/the-merciful-obtain-mercy", "Dieter F. Uchtdorf", "Los misericordiosos obtienen misericordia", "The Merciful Obtain Mercy", "e17a19add440f5e6bd1f63d861744e666e4cbd7a", 1007),
      talk("2005/10/forgiveness", "Gordon B. Hinckley", "El perdón", "Forgiveness", "f67cdc61c02b30e1ca7b982a229cd20dc5286e73", 1153),
      talk("2007/04/the-healing-power-of-forgiveness", "James E. Faust", "El poder sanador del perdón", "The Healing Power of Forgiveness", "d78eb5f81ff3636e592711c080ad369fbbe14643", 940),
      talk("2012/04/the-laborers-in-the-vineyard", "Jeffrey R. Holland", "Los obreros de la viña", "The Laborers in the Vineyard", "22b9ec103b1a948147e55efc05492fb4d0be88e3", 923),
    ],
  },
  {
    name: "Revelación",
    talks: [
      talk("2020/04/45nelson", "Russell M. Nelson", "Escúchalo", "Hear Him", "5b57adc3ed9874787a8844aa8851d445fcfcb1c8", 1464),
      talk("2018/04/revelation-for-the-church-revelation-for-our-lives", "Russell M. Nelson", "Revelación para la Iglesia, revelación para nuestras vidas", "Revelation for the Church, Revelation for Our Lives", "4e342b3a6145553b6a42149eb214447b7b16f7a4", 1228),
      talk("2011/04/the-spirit-of-revelation", "David A. Bednar", "El espíritu de revelación", "The Spirit of Revelation", "0ebb528d15faea9d221d1fba804a40254e195962", 964),
      talk("2007/10/o-remember-remember", "Henry B. Eyring", "¡Oh recordad, recordad!", "O Remember, Remember", "843c9b1147733aa47ac16e60c2f37e89c5f76aa4", 888),
    ],
  },
  {
    name: "Discipulado",
    talks: [
      talk("2000/10/the-challenge-to-become", "Dallin H. Oaks", "El desafío de lo que debemos llegar a ser", "The Challenge to Become", "d2ea62a17151d1b2d1b5c8bb76879ae72c1124e8", 1027),
      talk("2007/10/good-better-best", "Dallin H. Oaks", "Bueno, Mejor, Excelente", "Good, Better, Best", "e0e563a24e83bec0f4c025b7d9f8f68572b7e712", 879),
      talk("1989/04/beware-of-pride", "Ezra Taft Benson", "Cuidaos del orgullo", "Beware of Pride", "649718390415698d538461f3b8bd4cb39c5ee1bf", 1211),
      talk("1995/10/swallowed-up-in-the-will-of-the-father", "Neal A. Maxwell", "“…Absorbida en la voluntad del Padre”", "“Swallowed Up in the Will of the Father”", "87a025b489897d0d80720838a46db6662138dda0", 982),
    ],
  },
  {
    name: "Familia",
    talks: [
      talk("1995/10/the-family-a-proclamation-to-the-world", "Gordon B. Hinckley", "La Familia: Una Proclamación para el Mundo", "The Family: A Proclamation to the World", "4b87901a3f1b1a55b702fcebf65ce17f984273d1", 507),
      talk("2025/10/21rasband", "Ronald A. Rasband", "La Proclamación sobre la familia: Palabras de Dios", "The Family Proclamation—Words from God", "es6d8ewsclcxs9jsvz3o6ynarw0uyeuec1b3gq4q", 837),
    ],
  },
];

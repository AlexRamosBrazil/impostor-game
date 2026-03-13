export type CategoryWithWords = {
  id: string;
  name: string;
  words: string[];
};

export const categories: CategoryWithWords[] = [
  {
    id: "filmes",
    name: "Filmes",
    words: ["Parasita", "Matrix", "Titanic", "Interestelar", "Shrek", "Gladiador"],
  },
  {
    id: "series",
    name: "Series",
    words: ["Breaking Bad", "Friends", "Dark", "Round 6", "The Office", "Narcos"],
  },
  {
    id: "videogames",
    name: "Videogames",
    words: ["Minecraft", "The Last of Us", "GTA V", "Elden Ring", "Fortnite", "Zelda"],
  },
  {
    id: "comidas",
    name: "Comidas",
    words: ["Pizza", "Lasanha", "Sushi", "Brigadeiro", "Feijoada", "Hamburguer"],
  },
  {
    id: "paises",
    name: "Paises",
    words: ["Brasil", "Japao", "Mexico", "Canada", "Italia", "India"],
  },
  {
    id: "animais",
    name: "Animais",
    words: ["Elefante", "Tigre", "Golfinho", "Lobo", "Pinguim", "Tartaruga"],
  },
  {
    id: "profissoes",
    name: "Profissoes",
    words: ["Medico", "Professor", "Advogado", "Piloto", "Arquiteto", "Veterinario"],
  },
  {
    id: "marcas",
    name: "Marcas",
    words: ["Apple", "Nike", "Samsung", "Ferrari", "LEGO", "Adidas"],
  },
];

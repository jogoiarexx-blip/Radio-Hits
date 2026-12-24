import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from gerar_catalogo import cover_for_genre, GENRE_COVERS, GENERIC_COVERS

class TestCapasEstilo(unittest.TestCase):
    def test_all_genres_have_distinct_webp_covers(self):
        self.assertEqual(len(GENRE_COVERS), 14)
        self.assertEqual(len(set(GENRE_COVERS.values())), 14)
        for genre, path in GENRE_COVERS.items():
            self.assertTrue(path.endswith('.webp'))
            self.assertTrue((Path(__file__).resolve().parents[1] / path).is_file(), genre)
            for original in GENERIC_COVERS:
                self.assertEqual(cover_for_genre(original, genre), path)

    def test_album_cover_is_preserved(self):
        original = './assets/capas/ze-henrique-gabriel-tremele.webp'
        self.assertEqual(cover_for_genre(original, 'Sertanejo'), original)

    def test_unknown_genre_has_fallback(self):
        self.assertEqual(cover_for_genre(None, 'Desconhecido'), './assets/capas/genero-radio-hits.svg')

if __name__ == '__main__': unittest.main()

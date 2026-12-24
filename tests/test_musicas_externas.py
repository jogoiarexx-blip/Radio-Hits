#!/usr/bin/env python3
"""A migração deve manter IDs e não precisar copiar o áudio para a pasta local."""
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import redirect_stdout
from io import StringIO
import json, sys, unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import gerar_catalogo as g

class FaixasExternas(unittest.TestCase):
    def test_manifest_while_mirror_exists_and_after_removal(self):
        manifest=json.loads((Path(__file__).resolve().parents[1]/'musicas-externas.json').read_text(encoding='utf8'))
        self.assertGreaterEqual(len(manifest['tracks']),28)
        with TemporaryDirectory() as d:
            root=Path(d); music=root/'musicas'; music.mkdir(); (root/'vinhetas').mkdir()
            for name in ('radio-hits-cada-5.mp3','radio-hits-alto-astral.mp3','radio-hits-classicos.mp3'):
                (root/'vinhetas'/name).touch()
            (music/'metadados.json').write_text('{}',encoding='utf8')
            (root/'musicas-externas.json').write_text(json.dumps(manifest),encoding='utf8')
            original=(g.ROOT,g.MUSIC,g.META,g.EXTERNAL,g.duration)
            try:
                g.ROOT=root;g.MUSIC=music;g.META=music/'metadados.json';g.EXTERNAL=root/'musicas-externas.json';g.duration=lambda _:10
                item=manifest['tracks'][0]; mirror=music/item['local'];mirror.parent.mkdir(parents=True);mirror.touch()
                with redirect_stdout(StringIO()):g.main()
                before=json.loads((root/'catalogo.json').read_text(encoding='utf8'))
                mirror.unlink()
                with redirect_stdout(StringIO()):g.main()
                after=json.loads((root/'catalogo.json').read_text(encoding='utf8'))
                songs=[t for t in after['tracks'] if not t.get('isJingle')]
                self.assertEqual(len(songs),len(manifest['tracks']))
                self.assertEqual(before['radioOrder'],after['radioOrder'])
                self.assertEqual(len({t['id'] for t in songs}),len(manifest['tracks']))
                self.assertTrue(all(t['src'].startswith('../playlist-radio-hits/sertanejo/') and t['src']==t['lowSrc'] for t in songs))
            finally:
                g.ROOT,g.MUSIC,g.META,g.EXTERNAL,g.duration=original

if __name__=='__main__': unittest.main()

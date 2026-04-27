import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FilmsService } from '../../services/films-service';
import { form } from '@angular/forms/signals';
import { MaterialModule } from '../../modules/material-module';
import { MatCard } from '@angular/material/card';
import { Postava } from '../../entities/postava';
import { Person } from '../../entities/person';

@Component({
  selector: 'app-film-edit',
  standalone: true,
  imports: [MaterialModule, MatCard],
  templateUrl: './films-edit.html',
})
export class FilmEdit implements OnInit {

  filmsService = inject(FilmsService);
  router = inject(Router);
  route = inject(ActivatedRoute);

  model = signal({
    nazov: '',
    slovenskyNazov: '',
    rok: 2000,
    imdbID: '',
    afi1998: '',
    afi2007: '',
    directors: [] as Person[],
    characters: [] as Postava[]
  });

  filmForm = form(this.model);

  newCharacter = signal('');

  filmId?: number;

  errors = computed(() => {
    const f = this.model();
    return {
      nazov: !f.nazov ? 'Povinné pole' : null,
      imdbID: !f.imdbID ? 'Povinné pole' : null,
      rok: f.rok < 1900 ? 'Neplatný rok' : null
    };
  });

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.filmId = Number(id);

      this.filmsService.getFilm(this.filmId).subscribe({
        next: (film: any) => {

          this.model.set({
            nazov: film.nazov || '',
            slovenskyNazov: film.slovenskyNazov || '',
            rok: film.rok || 2000,
            imdbID: film.imdbID || '',

            afi1998: film.poradieVRebricku?.["AFI 1998"] || '',
            afi2007: film.poradieVRebricku?.["AFI 2007"] || '',

            directors: (film.reziser || []).map((r: any) =>
              new Person(
                r?.id || 0,
                r?.krstneMeno || '',
                r?.stredneMeno || '',
                r?.priezvisko || ''
              )
            ),

            characters: (film.postava || []).map((p: any) =>
              new Postava(
                p?.postava || '',
                p?.dolezitost || "vedľajšia postava",
                new Person(
                  p?.herec?.id || 1,
                  p?.herec?.krstneMeno || '',
                  p?.herec?.stredneMeno || '',
                  p?.herec?.priezvisko || ''
                )
              )
            )
          });

        },
        error: () => this.router.navigateByUrl('/films')
      });
    }
  }

  update(field: string, value: any) {
    this.model.update(f => ({ ...f, [field]: value }));
  }

  updateDirector(i: number, field: string, value: string) {
    this.model.update(f => {
      const updated = [...f.directors];

      updated[i] = {
        ...updated[i],
        [field]: value
      };

      return { ...f, directors: updated };
    });
  }

  updateCharacter(i: number, field: string, value: string) {
    this.model.update(f => {
      const updated = [...f.characters];

      if (field === 'postava') {
        updated[i].postava = value;
      } else {
        updated[i].herec = {
          ...updated[i].herec,
          [field]: value
        };
      }

      return { ...f, characters: updated };
    });
  }

  addDirector() {
    this.model.update(f => ({
      ...f,
      directors: [
        ...f.directors,
        new Person(0, '', '', '')
      ]
    }));
  }

  removeDirector(i: number) {
    this.model.update(f => ({
      ...f,
      directors: f.directors.filter((_, idx) => idx !== i)
    }));
  }

  addCharacter() {
    const val = this.newCharacter().trim();
    if (!val) return;

    this.model.update(f => ({
      ...f,
      characters: [
        ...f.characters,
        new Postava(
          val,
          "vedľajšia postava",
          new Person(1, '', '', '')
        )
      ]
    }));

    this.newCharacter.set('');
  }

  removeCharacter(i: number) {
    this.model.update(f => ({
      ...f,
      characters: f.characters.filter((_, idx) => idx !== i)
    }));
  }

  save() {

    const f = this.model();

    const body: any = {
      nazov: f.nazov,
      slovenskyNazov: f.slovenskyNazov,
      rok: f.rok,
      imdbID: f.imdbID,

      poradieVRebricku: {
        ...(f.afi1998 ? { "AFI 1998": Number(f.afi1998) } : {}),
        ...(f.afi2007 ? { "AFI 2007": Number(f.afi2007) } : {})
      },

      // directors
      reziser: f.directors.map(d => ({
        id: d.id || 0,
        krstneMeno: d.krstneMeno || '',
        stredneMeno: d.stredneMeno || '',
        priezvisko: d.priezvisko || ''
      })),

      // characters
      postava: f.characters.map(c => ({
        postava: c.postava,
        dolezitost: c.dolezitost,
        herec: {
          id: c.herec.id || 1,
          krstneMeno: c.herec.krstneMeno || '',
          stredneMeno: c.herec.stredneMeno || '',
          priezvisko: c.herec.priezvisko || ''
        }
      }))
    };

    if (this.filmId) {
      body.id = this.filmId;
    }

    this.filmsService.createFilm(body)
      .subscribe(() => this.router.navigateByUrl('/films'));
  }
}

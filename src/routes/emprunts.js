import { Router } from 'express';
import { z } from 'zod';
import { eq, and, isNull } from 'drizzle-orm';
import { db } from '../db/index.js';
import { emprunts, livres } from '../db/schema.js';
import { validate } from '../middlewares/validate.js';
import { authentifier, autoriser } from '../middlewares/auth.js';
import { MAX_EMPRUNTS, formaterDate, dateRetourPrevue, estEnRetard, peutEmprunter } from '../utils/emprunts.js';

const router = Router();

router.post('/', authentifier,
    validate(z.object({ livreId: z.number().int().positive() })),   // 400
    (req, res) => {
        const { livreId } = req.body;
        const utilisateurId = req.utilisateur.id;   // vient du token, pas du body !

        // 404 : le livre existe-t-il ?
        const livre = db.query.livres.findFirst({ where: eq(livres.id, livreId) }).sync();
        if (!livre) return res.status(404).json({ erreur: 'Livre introuvable' });

        // 409 : le livre est-il déjà emprunté (emprunt sans dateRetour) ?
        const dejaEmprunte = db.query.emprunts.findFirst({
            where: and(eq(emprunts.livreId, livreId), isNull(emprunts.dateRetour)),
        }).sync();
        if (dejaEmprunte) return res.status(409).json({ erreur: 'Livre déjà emprunté' });

        // 409 : l'utilisateur a-t-il déjà 3 emprunts en cours ?
        const enCours = db.query.emprunts.findMany({
            where: and(eq(emprunts.utilisateurId, utilisateurId), isNull(emprunts.dateRetour)),
        }).sync();
        if (!peutEmprunter(enCours.length))
            return res.status(409).json({ erreur: `Maximum ${MAX_EMPRUNTS} emprunts en cours` });

        // 201 : les dates sont calculées par le serveur
        const dateEmprunt = formaterDate();
        const [emprunt] = db.insert(emprunts).values({
            livreId,
            utilisateurId,
            dateEmprunt,
            dateRetourPrevue: dateRetourPrevue(dateEmprunt),
        }).returning().all();

        res.status(201).json(emprunt);
    });

router.get('/moi', authentifier, (req, res) => {
    const mesEmprunts = db.query.emprunts.findMany({
        where: eq(emprunts.utilisateurId, req.utilisateur.id),
        with: { livre: true },
    }).sync();
    res.json(mesEmprunts);
})

router.patch('/:id/retour', authentifier, (req, res) => {
    const id = Number(req.params.id);
    const emprunt = db.query.emprunts.findFirst({ where: eq(emprunts.id, id) }).sync();
    if (!emprunt) return res.status(404).json({ erreur: 'Emprunt introuvable' });
    // seul le propriétaire de l'emprunt OU un admin peut rendre le livre
    if (emprunt.utilisateurId !== req.utilisateur.id && req.utilisateur.role !== 'admin')
        return res.status(403).json({ erreur: "Ce n'est pas votre emprunt" });
    if (emprunt.dateRetour) return res.status(409).json({ erreur: 'Livre déjà rendu' });
    const [maj] = db.update(emprunts)
        .set({ dateRetour: formaterDate() })
        .where(eq(emprunts.id, id))
        .returning().all();

    res.json(maj);
})

router.get('/', authentifier, autoriser("admin"), (req, res) => {
    const tous = db.query.emprunts.findMany({
        with: { livre: true, utilisateur: { columns: { id: true, email: true } } },
    }).sync();

    // ?enRetard=true → on garde seulement les emprunts en retard (règle dans utils/emprunts.js)
    const resultat = req.query.enRetard === 'true' ? tous.filter((e) => estEnRetard(e)) : tous;

    res.json(resultat);
})

export default router
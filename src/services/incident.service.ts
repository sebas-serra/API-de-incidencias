import type {
  IIncident,
  CreateIncidentInput,
} from '../interfaces/incident.interface.js';
import * as incidentRepository from '../repositories/incident.repository.js';
import { HttpError } from '../errors/http-error.js';

export function getAllIncidents(): IIncident[] {
  return incidentRepository.findAll();
}

export function getIncidentById(id: number): IIncident {
  const incident = incidentRepository.findById(id);

  if (incident === null) {
    throw new HttpError(404, `No existe ninguna incidencia con id ${id}`);
  }

  return incident;
}

export function createIncident(input: CreateIncidentInput): IIncident {
  const title = input.title.trim();

  if (incidentRepository.findByTitle(title) !== null) {
    throw new HttpError(
      409,
      `Ya existe una incidencia con el título "${title}"`
    );
  }

  return incidentRepository.create({ title, priority: input.priority });
}

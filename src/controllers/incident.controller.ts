import type { Request, Response, NextFunction } from 'express';
import * as incidentService from '../services/incident.service.js';
import { HttpError } from '../errors/http-error.js';
import type {
  CreateIncidentInput,
  Priority,
} from '../interfaces/incident.interface.js';

export function getAll(_req: Request, res: Response, next: NextFunction): void {
  try {
    const data = incidentService.getAllIncidents();
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export function getById(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): void {
  try {
    const rawId = req.params.id;

    // Solo dígitos y sin empezar por 0: "1", "25"... (rechaza "abc", "0", "-3", "1.5")
    if (!/^[1-9]\d*$/.test(rawId)) {
      throw new HttpError(400, 'El id debe ser un número entero positivo');
    }

    const id = Number(rawId);
    const data = incidentService.getIncidentById(id);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

function isPriority(value: unknown): value is Priority {
  return value === 'low' || value === 'high';
}

export function create(req: Request, res: Response, next: NextFunction): void {
  try {
    const body: unknown = req.body;

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new HttpError(400, 'El body debe ser un objeto JSON');
    }

    const { title, priority } = body as Record<string, unknown>;

    if (typeof title !== 'string' || title.trim() === '') {
      throw new HttpError(400, 'title es obligatorio y no puede estar vacío');
    }

    if (!isPriority(priority)) {
      throw new HttpError(400, "priority debe ser 'low' o 'high'");
    }

    // Solo title y priority: el resto de campos del body se ignoran
    const input: CreateIncidentInput = { title: title.trim(), priority };

    const data = incidentService.createIncident(input);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

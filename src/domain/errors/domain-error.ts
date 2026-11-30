export class DomainError extends Error {
  constructor(
    message: string,
    readonly code: string = "domain_error",
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(
    readonly entity: string,
    readonly id: string,
  ) {
    super(`${entity} ${id} not found`, "not_found");
  }
}

export class ForbiddenError extends DomainError {
  constructor(readonly permission: string) {
    super(`missing permission ${permission}`, "forbidden");
  }
}

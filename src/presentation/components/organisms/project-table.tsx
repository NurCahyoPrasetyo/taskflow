import Link from "next/link";
import type { ProjectListItemDto } from "@/application/dto/project";
import { clientPath, projectPath } from "@/lib/routes";
import {
  ClientCodeBadge,
  ClientColorDot,
} from "../molecules/client-code-badge";
import { ProjectStatusBadge } from "../molecules/project-status-badge";

/** Tabel project: nama, client, dan status. */
export function ProjectTable({ projects }: { projects: ProjectListItemDto[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <caption className="sr-only">Daftar project</caption>
        <thead className="border-b bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              Nama
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Client
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.id} className="border-b last:border-b-0">
              <td className="px-3 py-2 font-medium">
                <Link
                  href={projectPath(project.slug)}
                  className="inline-flex items-center gap-2 underline-offset-4 hover:underline"
                >
                  <ClientColorDot color={project.color} />
                  {project.name}
                </Link>
              </td>
              <td className="px-3 py-2">
                <Link
                  href={clientPath(project.clientId)}
                  className="inline-flex items-center gap-2 underline-offset-4 hover:underline"
                >
                  <ClientCodeBadge
                    code={project.clientCode}
                    color={project.clientColor}
                  />
                  <span className="hidden sm:inline">{project.clientName}</span>
                </Link>
              </td>
              <td className="px-3 py-2">
                <ProjectStatusBadge status={project.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

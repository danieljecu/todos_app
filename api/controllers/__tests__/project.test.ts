import * as ProjectController from "../project";
import { ProjectService } from "../../services";
import { Request, Response } from "express";

jest.mock("../../services/project.service");

const mockResponse = () => {
  const res = {} as Response;
  res.sendStatus = jest.fn().mockReturnValue(res);
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("/project route Controller", () => {
  describe("given user is logged in", () => {
    describe("getProject", () => {
      it("get the project by project id", async () => {
        const req = {
          params: { project_id: "1" },
          user: { id: 7, email: "user@example.com" },
        };
        const res = mockResponse();
        const mockReturnValue = {
          id: 1,
          name: "Project 1",
          task_lists: [],
        };

        (ProjectService.getProjectById as jest.Mock).mockResolvedValue(mockReturnValue);

        await ProjectController.getProject(req as any, res as any);

        expect(ProjectService.getProjectById).toHaveBeenCalledWith("1", 7);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(mockReturnValue);
      });
    });

    describe("getAllProjects", () => {
      it("should return status 200 and an array of projects", async () => {
        const req = {
          params: {},
          query: {},
          user: { id: 7, email: "user@example.com" },
        };
        const res = mockResponse();
        const result = [{ id: 1, name: "Project 1", task_lists: [] }];
        (ProjectService.getProjectsWithTasklistIds as jest.Mock).mockResolvedValue(result);

        await ProjectController.getAllProjects(req as Request, res);

        expect(ProjectService.getProjectsWithTasklistIds).toHaveBeenCalledWith(7);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(result);
      });

      it("should return 200 and an empty array when there are no projects", async () => {
        const req = {
          params: {},
          query: {},
          user: { id: 7, email: "user@example.com" },
        };
        const res = mockResponse();
        (ProjectService.getProjectsWithTasklistIds as jest.Mock).mockResolvedValue([]);

        await ProjectController.getAllProjects(req as Request, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith([]);
      });
    });

    describe("createProject", () => {
      it("should return 201 when created", async () => {
        const req = {
          body: { name: "Mario's Pizzeria project" },
          user: { id: 2, email: "mario@example.com" },
        };
        const res = mockResponse();
        const mockReturnValue = {
          id: 12,
          name: `Mario's Pizzeria project`,
          task_lists: [],
        };
        (ProjectService.createProject as jest.Mock).mockResolvedValue(mockReturnValue);

        await ProjectController.createProject(req as Request, res);

        expect(ProjectService.createProject).toHaveBeenCalledWith(
          "Mario's Pizzeria project",
          2
        );
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(mockReturnValue);
      });
    });
  });
});

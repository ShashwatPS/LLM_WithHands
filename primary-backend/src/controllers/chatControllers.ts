import { Request, Response } from "express";
import { randomUUID } from "crypto";
import dotenv from "dotenv";
import { saveSessionToDatabase, updateSessionTitle, deleteSessionFromDatabase, getAllSessionsFromDb } from "../services/chatService";
import { getAllUserTokensFromSecretManager } from '../services/secretManager';

dotenv.config();

export const InsertSession = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;
        let { title } = req.query as { title: string };

        if ( !title ) {
            title = "New Chat"; 
        }

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const sessionId = randomUUID(); 
        const myHeaders = new Headers();
        myHeaders.append("super_secret", "supersecret_supersecret_supersecret");
        myHeaders.append("Content-Type", "application/json");

        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            body: "",
            redirect: "follow" as RequestRedirect
        };

        const response = await fetch(
            `${process.env.MCP_URL}/apps/main_agent/users/${userId}/sessions/${sessionId}`,
            requestOptions
        );

        const result = await response.text();
        await saveSessionToDatabase(userId, title, sessionId);

        if (response.status !== 200) {
            throw new Error(`Failed to create session: ${result}`);
        }

        return res.status(200).json({ message: "Session created successfully", data: result });
    } catch (error) {
        console.error("Error inserting session:", error);
        return res.status(500).json({ error: "Failed to insert session" });
    }
}

export const deleteSession = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;
        const { sessionId }  = req.query as { sessionId: string };

        if (!userId || !sessionId) {
            return res.status(400).json({ error: "Missing userId or sessionId" });
        }

        const myHeaders = new Headers();
        myHeaders.append("super_secret", "supersecret_supersecret_supersecret");

        const requestOptions = {
            method: "DELETE",
            headers: myHeaders,
            redirect: "follow" as RequestRedirect
        };

        const response = await fetch(
            `${process.env.MCP_URL}/apps/main_agent/users/${userId}/sessions/${sessionId}`,
            requestOptions
        );

        const result = await response.text();
        await deleteSessionFromDatabase(userId, sessionId);

        if (response.status !== 200) {
            throw new Error(`Failed to delete session: ${result}`);
        }

        return res.status(200).json({ message: "Session deleted successfully", data: result });
    } catch (error) {
        console.error("Error deleting session:", error);
        return res.status(500).json({ error: "Failed to delete session" });
    }
}

export const updateTitle = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;
        const { title, sessionId } = req.query as { title: string; sessionId: string };

        if (!userId || !sessionId || !title) {
            return res.status(400).json({ error: "Missing userId, sessionId or title" });
        }

        await updateSessionTitle(userId, sessionId, title);

        return res.status(200).json({ message: "Session title updated successfully"});
    } catch (error) {
        console.error("Error updating session title:", error);
        return res.status(500).json({ error: "Failed to update session title" });
    }
}


export const getAllSessions = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const data = await getAllSessionsFromDb(userId);

        if (!data) {
            return res.status(404).json({ error: "No sessions found" });
        }

        return res.status(200).json({ data });
    } catch (error) {
        console.error("Error fetching sessions:", error);
        return res.status(500).json({ error: "Failed to fetch sessions" });
    }
}

export const chatEndpoint = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;
        const { session_id, message } = req.body;
        const decoder = new TextDecoder("utf-8");
        let accumulatedText = "";

        console.log("userId", message);

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const tokenData = await getAllUserTokensFromSecretManager(userId);

        if( !tokenData) {
            return res.status(400).json({ error: "No tokens found for user" });
        }

        if (!userId || !session_id || !message) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const myHeaders = new Headers();
        myHeaders.append("Content-Type", "application/json");
        myHeaders.append("super_secret", "supersecret_supersecret_supersecret");
        myHeaders.append("user_id", userId);
        for (const [integration, token] of Object.entries(tokenData)) {
            const tokenKey = `${integration}_accessToken`;
            req.body[tokenKey] = token;
            myHeaders.append(tokenKey, token.accessToken);
        }

        const raw = JSON.stringify({
            app_name: "main_agent",
            user_id: userId,
            session_id,
            new_message: {
                role: "user",
                parts: [
                    { text: message }
                ]
            },
            streaming: "true"
        });

        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            body: raw,
            redirect: "follow" as RequestRedirect
        };

        const response = await fetch(`${process.env.MCP_URL}/run_sse`, requestOptions);
        if (!response.body) {
            return res.status(500).json({ error: "No response body from upstream" });
        }
        res.status(response.status);
        res.setHeader('Content-Type', 'text/event-stream');
        for await (const chunk of response.body as any) {
            const text = decoder.decode(chunk, { stream: true });
            const cleanedText = text.replace(/^data:\s*/gm, "").trim();
            console.log("cleanedText", cleanedText);

            accumulatedText += cleanedText;
            
            try {
                const parsed = JSON.parse(accumulatedText);
                accumulatedText = "";

                if (parsed.content?.parts?.[0]?.text) {
                    if (parsed.usageMetadata.totalTokenCount) {
                        console.log("Total token count:", parsed.usageMetadata.totalTokenCount);
                    }
                    const data = {
                        role: "model",
                        type: "response",
                        response: parsed.content.parts[0].text || "",
                    };
                    res.write(`data: ${JSON.stringify(data)}\n\n`);
                }

                if ( parsed.content.parts?.[0]?.functionCall ) {
                    if (parsed.usageMetadata.totalTokenCount) {
                        console.log("Total token count:", parsed.usageMetadata.totalTokenCount);
                    }
                    const data = {
                        role: "model",
                        type: "functionCalled",
                        name: parsed.content.parts[0].functionCall.name,
                        response: parsed.content.parts[0].functionCall.args || "",
                    };
                    res.write(`data: ${JSON.stringify(data)}\n\n`);
                }

                if (parsed.content.parts?.[0]?.functionResponse) {
                    const data = {
                        role: "model",
                        type: "functionResponse",
                        name: parsed.content.parts[0].functionResponse.name,
                        response: parsed.content.parts[0].functionResponse.response.result.content[0].text || "",
                    };
                    res.write(`data: ${JSON.stringify(data)}\n\n`);
                }

                res.write(`data: [DONE]\n\n`);
            } catch (error) {
                // If JSON parsing fails, we'll continue accumulating more chunks
                console.log("Accumulated incomplete JSON, waiting for more chunks...");
            }
        }
        res.end();
    } catch (error) {
        console.error("Error in chatEndpoint:", error);
        return res.status(500).json({ error: "Failed to process chat request" });
    }
}

export const getChatsBySession = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;
        const { sessionId } = req.query as { sessionId: string };
        const formattedData: any[] = [];

        if (!userId || !sessionId) {
            return res.status(400).json({ error: "Missing userId or sessionId" });
        }

        const myHeaders = new Headers();
        myHeaders.append("super_secret", "supersecret_supersecret_supersecret");

        const requestOptions = {
            method: "GET",
            headers: myHeaders,
            redirect: "follow" as RequestRedirect
        };

        const url = `${process.env.MCP_URL}/apps/main_agent/users/${userId}/sessions/${sessionId}`;
        const response = await fetch(url, requestOptions);
        const result = await response.text();
        const parsedResult = JSON.parse(result);

        parsedResult.events.forEach((chat: any) => {
            if ( chat.content.role == "user" && chat?.content?.parts?.[0]?.text ) {

                formattedData.push({
                    role: "user",
                    type: "response",
                    message: chat.content.parts[0].text || "",
                });
            } else if ( chat.content.role == "model" && chat?.content?.parts?.[0]?.text ) {
                formattedData.push({
                    role: "model",
                    type: "response",
                    response: chat.content.parts[0].text || "",
                });
            } else if ( chat?.content?.parts?.[0]?.functionCall ) {
                formattedData.push({
                    role: "model",
                    type: "functionCalled",
                    name: chat.content.parts[0].functionCall.name,
                    response: chat.content.parts[0].functionCall.args || "",
                });
            } else if ( chat?.content?.parts?.[0]?.functionResponse ) {
                formattedData.push({
                    role: "model",
                    type: "functionResponse",
                    name: chat.content.parts[0].functionResponse.name,
                    response: chat.content.parts[0].functionResponse.response.result.content[0].text ||
                        "",
                });
            }
        })
        

        if (response.status !== 200) {
            return res.status(response.status).json({ error: "Failed to fetch chats", details: result });
        }

        return res.status(200).json(formattedData);
    } catch (error) {
        console.error("Error in getChatsBySession:", error);
        return res.status(500).json({ error: "Failed to fetch chats for session" });
    }
}
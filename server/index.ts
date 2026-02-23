import { Hono } from "hono";
import {todos} from "./data.json"
const app=new Hono();
app.get('/todos/:id',(c)=>{
    const todoId=c.req.param("id")
    const todoIndex=Number(todoId)
    const todo=todos[todoIndex]||{} //if todoindex gets 4 then it is undefined so we always return empty object
    return c.json(todo);
})

export default app
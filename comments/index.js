import express  from "express"
import {randomBytes}  from "crypto"
import bodyParser from "body-parser"
import cors from "cors"
import axios from "axios"


const app=express();
app.use(bodyParser.json());
app.use(cors());

const commentsByPostId={};

app.get('/post/:id/comments',(req,res)=>{
     res.send(commentsByPostId[req.params.id] || []);
})

app.post('/post/:id/comments',async(req,res)=>{
    const commentId=randomBytes(4).toString('hex');
    const {content} = req.body;

    const comments =  commentsByPostId[req.params.id] || [];
    comments.push({
        id:commentId,
        content,
        status:'pending'
    });

    commentsByPostId[req.params.id]=comments;

    await axios.post("http://event-srv:4005/events",{
        type:"CommentCreated",
        data:{
            id:commentId,
            content,
            postId:req.params.id,
            status:'pending'
        }
    })

    res.status(201).send(comments);

})


app.post("/events",async(req,res)=>{
    const {type,data} = req.body;
    console.log(type);

    if(type==="CommentModerated"){ 
        const  {id,postId,status,content} = data ;
        const comments = commentsByPostId[postId];
        const comment = comments.find(comment => {
            return comment.id === id
        });

        comment.status = status;

        await axios.post("http://event-srv:4005/events",{
        type:"CommentUpdated",
        data:{
            id,
            content,
            postId,
            status
        }
    })
    }
    res.send({});
})




app.listen(4001,()=>{console.log("server running on port 4001")});